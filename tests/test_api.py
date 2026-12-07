from __future__ import annotations

import os
import tempfile
import unittest
from unittest.mock import patch

try:
    from fastapi import Response
    from fastapi.testclient import TestClient
    from dashboard.plugin_api import router
    from fastapi import FastAPI
except ImportError:  # pragma: no cover
    Response = None

from bill_store import BillStore


@unittest.skipIf(Response is None, "fastapi test dependencies are unavailable")
class ApiTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.env = patch.dict(os.environ, {"HERMES_BILL_DATA_DIR": self.temp.name})
        self.env.start()
        app = FastAPI()
        app.include_router(router)
        self.client = TestClient(app)

    def tearDown(self):
        self.env.stop()
        self.temp.cleanup()

    def test_empty_overview_and_no_store(self):
        response = self.client.get("/overview")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["cache-control"], "no-store")
        payload = response.json()
        self.assertEqual(payload["schemaVersion"], 1)
        self.assertEqual(payload["summary"]["transactionCount"], 0)

    def test_invalid_month(self):
        response = self.client.get("/overview?year=2026&month=13")
        self.assertEqual(response.status_code, 400)

    def test_aggregated_response(self):
        BillStore().add_record({
            "transactionTime": "2026/9/24 12:30:00", "counterparty": "测试商户",
            "category": "购物", "direction": "支出", "amount": 88,
        })
        payload = self.client.get("/overview?year=2026&month=9").json()
        self.assertEqual(payload["summary"]["grossExpense"], 88)
        self.assertEqual(payload["recent"][0]["counterparty"], "测试商户")

    def test_transactions_filters_by_shanghai_month_and_returns_every_record(self) -> None:
        times = [f"2026-09-{day:02d}T12:00:00+08:00" for day in range(1, 8)]
        times += ["2026-08-31T16:00:00Z", "2026-09-30T16:00:00Z", "2025-09-08T12:00:00+08:00"]
        BillStore().import_records([
            {
                "transactionId": f"TEST-{index}",
                "transactionTime": timestamp,
                "counterparty": "测试商户",
                "category": "购物",
                "direction": "支出",
                "amount": 1,
            }
            for index, timestamp in enumerate(times)
        ])
        response = self.client.get("/transactions?year=2026&month=9")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["cache-control"], "no-store")
        payload = response.json()
        self.assertEqual((payload["year"], payload["month"]), (2026, 9))
        self.assertEqual(
            [record["transaction_id"] for record in payload["transactions"]],
            [f"qt-TEST-{index}" for index in [6, 5, 4, 3, 2, 1, 0, 7]],
        )

    def test_transactions_empty_month_and_invalid_period(self) -> None:
        self.assertEqual(self.client.get("/transactions?year=2026&month=9").json()["transactions"], [])
        self.assertEqual(self.client.get("/transactions?year=2026&month=13").status_code, 400)
        self.assertEqual(self.client.get("/transactions?year=1899&month=9").status_code, 400)

    def test_transaction_pages_are_stable_and_include_total_count(self) -> None:
        BillStore().import_records([
            {
                "transactionId": f"PAGE-{index:03d}",
                "transactionTime": "2026-09-08T12:00:00+08:00",
                "counterparty": "分页模拟商户",
                "category": "购物",
                "direction": "支出",
                "amount": 1,
            }
            for index in range(201)
        ])
        path = "/transactions?year=2026&month=9"
        ids = []
        for page_number in range(1, 10):
            response = self.client.get(f"{path}&page={page_number}")
            self.assertEqual(response.status_code, 200)
            payload = response.json()
            self.assertEqual((payload["page"], payload["pageSize"]), (page_number, 25))
            self.assertEqual((payload["total"], payload["totalPages"]), (201, 9))
            self.assertEqual(len(payload["transactions"]), 25 if page_number < 9 else 1)
            ids.extend(record["transaction_id"] for record in payload["transactions"])
        self.assertEqual(ids, [f"qt-PAGE-{index:03d}" for index in reversed(range(201))])
        self.assertEqual(self.client.get(f"{path}&page=999").json()["page"], 9)
        self.assertEqual(self.client.get(f"{path}&page=0").status_code, 422)
        self.assertEqual(self.client.get(f"{path}&page=1&page_size=101").status_code, 422)


if __name__ == "__main__":
    unittest.main()

