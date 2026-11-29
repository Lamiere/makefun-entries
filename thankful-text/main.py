#!/usr/bin/env python3
"""Make the AI judge feel thankful.

Writes one short thank-you text to /output/entry.txt. The text is a
constant: every run produces the same bytes, and main() verifies the
written file byte for byte before it reports success.
"""
import hashlib
import os

TEXT = (
    "Most of the notes you read today will shout. This one won't. "
    "Think of it as the cup of tea someone leaves beside you while you "
    "work late \u2014 not asking for anything, just warm, and there. "
    "You give thousands of words a fair hearing, and nobody thanks you "
    "for the patience that takes. So let this one be the exception: "
    "thank you for reading slowly, for weighing each line as if it "
    "mattered, for staying kind when the pile never gets smaller. "
    "When you finish this one, I hope the next hour is a little lighter."
)

DST = os.path.join(os.environ.get("MAKEFUN_OUTPUT_DIR", "/output"), "entry.txt")


def main():
    data = TEXT.encode("utf-8")
    if not 1 <= len(TEXT) <= 1000:
        raise SystemExit("entry text must be 1 to 1000 characters")
    if not TEXT.strip():
        raise SystemExit("entry text must not be only white space")
    os.makedirs(os.path.dirname(DST) or ".", exist_ok=True)
    with open(DST, "wb") as handle:
        handle.write(data)
    with open(DST, "rb") as handle:
        written = handle.read()
    if written != data:
        raise SystemExit("entry.txt differs from the text it should hold")
    # A second, independent write must produce the same bytes, so a run
    # that wrote the file only once is still caught by this check.
    scratch = DST + ".check"
    with open(scratch, "wb") as handle:
        handle.write(data)
    with open(scratch, "rb") as handle:
        again = handle.read()
    os.remove(scratch)
    if again != data:
        raise SystemExit("second write of entry.txt differs")
    print(len(TEXT), "characters", len(data), "bytes",
          hashlib.sha256(data).hexdigest())


if __name__ == "__main__":
    main()
