from datetime import datetime
import unittest

from qa_demo import demo_deadline


class DemoDeadlineTests(unittest.TestCase):
    def test_manual_and_explicit_deadline(self):
        end = datetime.fromisoformat("2027-01-08T16:00:00+00:00").timestamp()
        late = "2030-01-01T00:00:00+00:00"
        self.assertEqual(demo_deadline("manual", end), float("inf"))
        self.assertGreater(demo_deadline(late, end), end)
        early = "2027-01-08T23:59:00+08:00"
        self.assertEqual(demo_deadline(early, end - 61), end - 60)
        for value, now in [(early, end - 60), (early, end), ("", end + 1),
                           ("2030-01-01T00:00:00", end - 1), ("invalid", end - 1)]:
            with self.subTest(value=value, now=now), self.assertRaises(ValueError):
                demo_deadline(value, now)
