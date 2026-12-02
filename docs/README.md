# Documentation

For everyone who uses the lab: what it is, how it is built, how to run it, and what each scenario is. The planning and working documents for people who *build* the lab are in [`.zazz/`](../.zazz/README.md).

**Status:** version 1 is built. All 77 scenarios are in the application code, each proven end to end through the gateway, and every test command in [setup-and-testing.md](setup-and-testing.md) runs from a clean clone. This index says what each document holds.

## Reference documents

| Document | Holds | Status |
| --- | --- | --- |
| [overview.md](overview.md) | The orientation for a first-time reader: what the lab is and why, the four services and stores, the gateway, the relays, the ephemeral lifecycle, and how a vulnerable operation pairs with a safe counterpart | Written |
| [architecture.md](architecture.md) | How the system is put together, and why. The lifecycle, the services, how they talk — with diagrams of the topology and a federated query | Written |
| [vulnerabilities/index.md](vulnerabilities/index.md) | What a scenario is, the families, how each one is documented, how to score a scanner — and the table of all 77 scenarios | Written |
| [vulnerabilities/attack-paths.md](vulnerabilities/attack-paths.md) | The cross-service attack path: one client call to the gateway reaching a different service, with sequence diagrams for a worked scenario and its counterpart | Written |
| [demonstrating-with-postman.md](demonstrating-with-postman.md) | The hands-on loop: start the lab, import and run the collections, and drive one vulnerable operation beside its counterpart end to end | Written |
| [services/](services/README.md) | The per-service view: each service's vulnerable operations grouped by family, each beside its protected counterpart source(s). Derived from `catalog/catalog.json` | Written |
| [vulnerabilities/dependencies.md](vulnerabilities/dependencies.md) | The vulnerable dependency pins and every advisory they carry, checked against the GitHub Advisory Database | Written |
| `vulnerabilities/<family>.md` or `vulnerabilities/<family>/` | One module per family, or a folder with an index and one file per scenario — the same sections and anchors in both: the flaw explained, reproduction with curl, Postman and Burp, the protected counterparts, the tests | Written |
| [setup-and-testing.md](setup-and-testing.md) | How to set up, test and exercise the lab: install, start, stop, every test command with what it proves and what it printed, curl and Postman against each service, the variables, and why there are relays | Written |

## The lab in one paragraph

A deliberately vulnerable NestJS application, built as a fake cryptocurrency exchange: one gateway serving a federated GraphQL schema, and three backend services for accounts (MongoDB), trading (MySQL) and notifications (SQLite), all in memory. It is started, preloaded with fake data, exercised, and shut down. Services never call each other. Every weakness has a stable ID, an automated test proving it is exploitable, and a protected counterpart that handles the identical payload safely.

Start with the [README](../README.md) for the objective and the warning, then the [project overview](overview.md) for the full picture, [architecture.md](architecture.md) for how it is built, and the [service docs](services/README.md) for each service's weaknesses beside their counterparts. To get hands-on, [demonstrating-with-postman.md](demonstrating-with-postman.md) drives a scenario end to end, and [vulnerabilities/attack-paths.md](vulnerabilities/attack-paths.md) traces how an exploit crosses between services.
