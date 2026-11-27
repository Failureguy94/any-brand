# Brand fuzz report

Seed 7 · 1000 generated tenants · 2 templates each (email, PDF) · fr 141, en 122, es 129, hi 117, he 126, ja 115, ar 126, de 124

| | Brands failing | Share |
| --- | ---: | ---: |
| Naive (brand colour as given, white text on it) | 604 | 60.4% |
| **Any Brand (derived)** | **0** | **0.0%** |

| Check | Naive | Any Brand |
| --- | ---: | ---: |
| `email/lint-contrast` | 604 | 0 |
| `audit: link on page` | 604 | 0 |
| `audit: button text` | 576 | 0 |
| `audit: link on card` | 576 | 0 |
| `audit: button edge on card` | 464 | 0 |
