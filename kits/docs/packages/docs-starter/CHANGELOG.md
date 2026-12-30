# Changelog

## [3.0.1](https://github.com/Miragon/brand-toolbox/compare/docs-starter-v3.0.0...docs-starter-v3.0.1) (2026-12-30)


### Bug Fixes

* **deps:** bump the npm group with 9 updates ([#473](https://github.com/Miragon/brand-toolbox/issues/473)) ([afd6917](https://github.com/Miragon/brand-toolbox/commit/afd691741e1eef6f61a636db69ac19a7f32c38d1))

## [3.0.0](https://github.com/Miragon/brand-toolbox/compare/docs-starter-v2.3.0...docs-starter-v3.0.0) (2026-12-23)


### ⚠ BREAKING CHANGES

* the packages and the projects they scaffold require Node 26 or newer. Customer pages must copy the updated netlify.toml.

### Features

* require Node 26 everywhere ([#451](https://github.com/Miragon/brand-toolbox/issues/451)) ([48f5558](https://github.com/Miragon/brand-toolbox/commit/48f55589b49bdecc9ba778aa584b43a9d25ab384))


### Bug Fixes

* **deps:** bump vite override to 6.4.6 (GHSA-p4f5-76q4-ffq7) ([#449](https://github.com/Miragon/brand-toolbox/issues/449)) ([9ade234](https://github.com/Miragon/brand-toolbox/commit/9ade23470a4c2fa6c269a55c28757a3346bbe52a))

## [2.3.0](https://github.com/Miragon/brand-toolbox/compare/docs-starter-v2.2.1...docs-starter-v2.3.0) (2026-12-18)


### Features

* **docs-starter:** add locales for a second language and make repo optional for private repos ([#429](https://github.com/Miragon/brand-toolbox/issues/429)) ([daf258b](https://github.com/Miragon/brand-toolbox/commit/daf258bf156447eb1a02182a705ffc80372dc33c)), refs [#226](https://github.com/Miragon/brand-toolbox/issues/226)

## [2.2.1](https://github.com/Miragon/brand-toolbox/compare/docs-starter-v2.2.0...docs-starter-v2.2.1) (2026-12-15)


### Bug Fixes

* **deps:** keep the vue and mermaid peers ranges so deck installs survive a vue bump ([#385](https://github.com/Miragon/brand-toolbox/issues/385)) ([c92174a](https://github.com/Miragon/brand-toolbox/commit/c92174ac4586b27fb7ccafd778fd2b14d2dcc4ef))

## [2.2.0](https://github.com/Miragon/brand-toolbox/compare/docs-starter-v2.1.0...docs-starter-v2.2.0) (2026-12-14)


### Features

* **docs-starter:** add a Sponsor button next to Star at the end of each docs page ([#377](https://github.com/Miragon/brand-toolbox/issues/377)) ([e0d4e25](https://github.com/Miragon/brand-toolbox/commit/e0d4e252c94f7e00cbb08060421e4b199c939144))


### Bug Fixes

* **deps:** bump the npm group with 10 updates ([#379](https://github.com/Miragon/brand-toolbox/issues/379)) ([1d7d600](https://github.com/Miragon/brand-toolbox/commit/1d7d6002ee8ca1608adb1aca76a488cedd836a99))

## [2.1.0](https://github.com/Miragon/brand-toolbox/compare/docs-starter-v2.0.0...docs-starter-v2.1.0) (2026-12-09)


### Features

* **docs-starter:** let CalBooking pass a query to Cal and emit booked ([#358](https://github.com/Miragon/brand-toolbox/issues/358)) ([570c688](https://github.com/Miragon/brand-toolbox/commit/570c68845bd2585c4283725275f13a0e179a7318))

## [2.0.0](https://github.com/Miragon/brand-toolbox/compare/docs-starter-v1.2.0...docs-starter-v2.0.0) (2026-12-07)


### ⚠ BREAKING CHANGES

* **docs-starter:** siteUrl is required. A build without it stops with "miragonDocs: siteUrl fehlt". Add siteUrl: "https://miragon.github.io" to miragonDocs({ … }); see kits/docs/MIGRATION.md.

### Features

* **docs-starter:** give every docs site a sitemap, canonical links, link previews and JSON-LD ([#356](https://github.com/Miragon/brand-toolbox/issues/356)) ([65d13f9](https://github.com/Miragon/brand-toolbox/commit/65d13f94b90a9a5f9a6cd083e53dc2e3ba9965ec))

## [1.2.0](https://github.com/Miragon/brand-toolbox/compare/docs-starter-v1.1.1...docs-starter-v1.2.0) (2026-12-04)


### Features

* **docs-starter:** embed booking pages from cal.miragon.io with CalBooking ([#345](https://github.com/Miragon/brand-toolbox/issues/345)) ([89d82c2](https://github.com/Miragon/brand-toolbox/commit/89d82c24d8fff8dd0bbc95787bf1e078a9253018))

## [1.1.1](https://github.com/Miragon/brand-toolbox/compare/docs-starter-v1.1.0...docs-starter-v1.1.1) (2026-11-30)


### Bug Fixes

* **deps:** bump the npm group with 6 updates ([#331](https://github.com/Miragon/brand-toolbox/issues/331)) ([64829b1](https://github.com/Miragon/brand-toolbox/commit/64829b18108f7dbd0d394772fb69d70b7250da63))

## [1.1.0](https://github.com/Miragon/brand-toolbox/compare/docs-starter-v1.0.1...docs-starter-v1.1.0) (2026-11-19)


### Features

* **docs-starter:** export single parts of the theme for sites with their own theme ([#309](https://github.com/Miragon/brand-toolbox/issues/309)) ([f856e35](https://github.com/Miragon/brand-toolbox/commit/f856e35989623d59ea7d1dac656312eaaf699c8d))

## [1.0.1](https://github.com/Miragon/brand-toolbox/compare/docs-starter-v1.0.0...docs-starter-v1.0.1) (2026-11-19)


### Bug Fixes

* require the Node versions the decks and docs sites actually need ([#305](https://github.com/Miragon/brand-toolbox/issues/305)) ([fc0cca2](https://github.com/Miragon/brand-toolbox/commit/fc0cca2480c6d505280f4097b11b01f52b37f227))

## 1.0.0 (2026-11-19)


### Features

* **docs-starter:** ship the Miragon docs kit as the npm package @miragon/docs-starter ([#296](https://github.com/Miragon/brand-toolbox/issues/296)) ([824ac77](https://github.com/Miragon/brand-toolbox/commit/824ac774ed932a213c3e8a30cfbbf855a1598269))
