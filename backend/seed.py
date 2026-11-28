#!/usr/bin/env python3
"""Reset the demo database with simulated Livingstone / Victoria Falls signals.

Run from the backend directory:

    python seed.py
"""

from __future__ import annotations

from app.seeding import seed


def main() -> None:
    summary = seed(reset=True)
    print("DemandOS seed complete. All figures are simulated demo data.")
    print(f"Destination: {summary['destination']}")
    print(f"Attractions: {summary['attractions']}")
    print(f"Signals:     {summary['signals']}")
    print(f"Lead gap:    {summary['lead_gap']}")
    print("Label:       Simulated demo data")


if __name__ == "__main__":
    main()
