import argparse
from discovery.runner import run_discovery


def main():
    parser = argparse.ArgumentParser(description="Gudpals multi-source Delhi NCR event discovery")
    parser.add_argument("--limit", type=int, choices=[10, 20], default=10)
    parser.add_argument("--target-age", type=int, default=50)
    parser.add_argument("--location", choices=["Delhi NCR"], default="Delhi NCR")
    parser.add_argument("--save-to-neon", action="store_true")
    args = parser.parse_args()
    run_discovery(max_events=args.limit, save_to_neon=args.save_to_neon, target_age=args.target_age, location=args.location)


if __name__ == "__main__":
    main()
