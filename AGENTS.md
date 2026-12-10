# Agent instructions

VCX is a deliberately vulnerable NestJS application for local security assessment. Keep every listener on `127.0.0.1`, use synthetic data, and stop the lab after a run. Keep the public API and dependency versions stable.

The application uses Node 24.11 or later and pnpm 12.23.0. Run the commands in the [setup guide](docs/README.md) from the repository root. Run the database suites serially. Use normal requests from entitled callers in application tests.
