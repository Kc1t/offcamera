import importlib.util
from pathlib import Path
import unittest

FILE = Path(__file__).resolve().parents[1] / 'voice' / 'trim-silence.py'
SPEC = importlib.util.spec_from_file_location('trim', FILE)
TRIM = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(TRIM)


class Remapping(unittest.TestCase):
    def test_cuts_remove_head_and_pauses_without_mutating_words(self):
        words = [{'w': 'Hello', 'i': 1.2, 'f': 1.5}, {'p': 'world', 'i': 4, 'f': 5}]
        joins = [{'cut_from_s': 2, 'cut_to_s': 3}]
        result = TRIM.remap(words, joins, 1, 4)
        self.assertEqual(result[0], {'w': 'Hello', 'p': 'Hello', 'i': .2, 'f': .5})
        self.assertEqual(result[1], {'w': 'world', 'p': 'world', 'i': 2, 'f': 3})
        self.assertEqual(words[0]['i'], 1.2)

    def test_reversed_or_non_finite_time_fails_before_output(self):
        for start, end in [(2, 1), (-1, 2), (float('nan'), 1)]:
            with self.assertRaises(ValueError):
                TRIM.remap([{'w': 'voice', 'i': start, 'f': end}], [], 0, 3)

    def test_word_across_a_cut_keeps_the_remaining_ends(self):
        result = TRIM.remap([{'p': 'voice', 'i': 1, 'f': 4}], [{'cut_from_s': 2, 'cut_to_s': 3}], 0, 4)
        self.assertEqual((result[0]['i'], result[0]['f']), (1, 3))


if __name__ == '__main__':
    unittest.main()
