def merge_intervals(intervals):
    """Merge overlapping or touching (start, end) pairs without mutating the input.

    Return a sorted list of tuples. Reject reversed intervals with ValueError.
    """
    merged = []
    for start, end in sorted(intervals):
        if start > end:
            raise ValueError("Reversed interval")
        if merged and start <= merged[-1][1]:
            merged[-1] = (merged[-1][0], max(merged[-1][1], end))
        else:
            merged.append((start, end))
    return merged
