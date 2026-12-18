import unittest
from intervals import merge_intervals


class IntervalTests(unittest.TestCase):
    def test_empty(self):
        self.assertEqual(merge_intervals([]), [])

    def test_chain(self):
        self.assertEqual(merge_intervals([(8, 10), (1, 3), (2, 6), (6, 8)]), [(1, 10)])

    def test_nested_and_duplicate(self):
        self.assertEqual(merge_intervals([(1, 9), (2, 4), (1, 9), (8, 10)]), [(1, 10)])

    def test_points_and_negatives(self):
        self.assertEqual(merge_intervals([(4, 4), (-3, -1), (-1, 0)]), [(-3, 0), (4, 4)])

    def test_no_mutation(self):
        values = [[7, 9], [1, 5], [2, 6]]
        self.assertEqual(merge_intervals(values), [(1, 6), (7, 9)])
        self.assertEqual(values, [[7, 9], [1, 5], [2, 6]])

    def test_reversed_inside_another_interval(self):
        with self.assertRaises(ValueError):
            merge_intervals([(0, 9), (6, 4)])
