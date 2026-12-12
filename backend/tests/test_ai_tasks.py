import unittest

from app.tasks.ai_tasks import generate_research_memo_task, generate_signal_task


class AITaskTests(unittest.TestCase):
    def test_unimplemented_tasks_return_no_generated_output(self):
        for task, args, field in (
            (generate_research_memo_task, ("XAUUSD", "What changed?"), "memo"),
            (generate_signal_task, ("XAUUSD", "trend"), "signal"),
        ):
            with self.subTest(task=task.name):
                result = task.apply(args=args, task_id="test-request", throw=True).get()
                self.assertEqual(result["task_id"], "test-request")
                self.assertEqual(result["instrument_id"], "XAUUSD")
                self.assertEqual(result["status"], "not_implemented")
                self.assertIsNone(result[field])
                self.assertIn("not implemented", result["error"])
