# Changelog

## [0.9.0](https://github.com/Miragon/brand-toolbox/compare/hub-template-v0.8.0...hub-template-v0.9.0) (2026-12-29)


### ⚠ BREAKING CHANGES

* the packages and the projects they scaffold require Node 26 or newer. Customer pages must copy the updated netlify.toml.

### Features

* require Node 26 everywhere ([#451](https://github.com/Miragon/brand-toolbox/issues/451)) ([48f5558](https://github.com/Miragon/brand-toolbox/commit/48f55589b49bdecc9ba778aa584b43a9d25ab384))


### Bug Fixes

* **deps:** bump the npm group with 8 updates ([#443](https://github.com/Miragon/brand-toolbox/issues/443)) ([f8339f9](https://github.com/Miragon/brand-toolbox/commit/f8339f9994302d753ae7569c4049c5ffe271e85a))
* **deps:** bump vite override to 6.4.6 (GHSA-p4f5-76q4-ffq7) ([#449](https://github.com/Miragon/brand-toolbox/issues/449)) ([9ade234](https://github.com/Miragon/brand-toolbox/commit/9ade23470a4c2fa6c269a55c28757a3346bbe52a))
* **hub-template:** keep the redirect after the sign-in on this site ([#496](https://github.com/Miragon/brand-toolbox/issues/496)) ([198f332](https://github.com/Miragon/brand-toolbox/commit/198f3322038e13f2a48478018da8603dadd119be))
* run repos made from the kits on the newest Node 26 patch ([#478](https://github.com/Miragon/brand-toolbox/issues/478)) ([43a6632](https://github.com/Miragon/brand-toolbox/commit/43a66329c2a06947a9b65a005e842a232f7d8f19))

## [0.8.0](https://github.com/Miragon/brand-toolbox/compare/hub-template-v0.7.0...hub-template-v0.8.0) (2026-12-18)


### Features

* **hub-template:** build the hub site on @miragon/docs-starter ([#430](https://github.com/Miragon/brand-toolbox/issues/430)) ([82cdde4](https://github.com/Miragon/brand-toolbox/commit/82cdde4b123f17a32b15323b69b26af7a07fbad5))

## [0.7.0](https://github.com/Miragon/brand-toolbox/compare/hub-template-v0.6.0...hub-template-v0.7.0) (2026-12-18)


### ⚠ BREAKING CHANGES

* **hub-template:** `hub-template sync` and `hub-template check` are gone; both fail and point to "Moving a hub off netlify/lib/hub" in the README.

### Features

* **hub-template:** import the sign-in code from the package instead of copying it into each hub ([#420](https://github.com/Miragon/brand-toolbox/issues/420)) ([566569b](https://github.com/Miragon/brand-toolbox/commit/566569b29c0916e45998c9876c6e739cfd03b55d)), refs [#418](https://github.com/Miragon/brand-toolbox/issues/418)

## [0.6.0](https://github.com/Miragon/brand-toolbox/compare/hub-template-v0.5.0...hub-template-v0.6.0) (2026-12-18)


### Features

* **hub-template:** support a hub in one language ([#415](https://github.com/Miragon/brand-toolbox/issues/415)) ([f90fafa](https://github.com/Miragon/brand-toolbox/commit/f90fafa99f195ca4be6d0d2eb11f92aab676b6ce)), refs [#412](https://github.com/Miragon/brand-toolbox/issues/412)


### Bug Fixes

* **deps:** bump the npm group with 10 updates ([#379](https://github.com/Miragon/brand-toolbox/issues/379)) ([1d7d600](https://github.com/Miragon/brand-toolbox/commit/1d7d6002ee8ca1608adb1aca76a488cedd836a99))
* **hub-template:** keep a long site title in its column and translate the theme labels ([#416](https://github.com/Miragon/brand-toolbox/issues/416)) ([5bf2066](https://github.com/Miragon/brand-toolbox/commit/5bf2066072d06d973159b1f047bbc8fc79b1f8e3)), refs [#413](https://github.com/Miragon/brand-toolbox/issues/413)
* **hub-template:** run sync and check through the npm bin link ([#414](https://github.com/Miragon/brand-toolbox/issues/414)) ([0115bf4](https://github.com/Miragon/brand-toolbox/commit/0115bf49c05bcdab71b4bb17d200cf6192ac8314))

## [0.5.0](https://github.com/Miragon/brand-toolbox/compare/hub-template-v0.4.0...hub-template-v0.5.0) (2026-12-09)


### Features

* **create-slidev-deck:** scaffold the hub with the latest hub-template instead of a pinned dependency ([#370](https://github.com/Miragon/brand-toolbox/issues/370)) ([e081a48](https://github.com/Miragon/brand-toolbox/commit/e081a48943d7addb868dfe42344a6236000efcef))

## [0.4.0](https://github.com/Miragon/brand-toolbox/compare/hub-template-v0.3.4...hub-template-v0.4.0) (2026-12-09)


### Features

* **hub-template:** scaffold and build customer pages behind a password check, with the hub-ergebnis skill ([#360](https://github.com/Miragon/brand-toolbox/issues/360)) ([fb61ede](https://github.com/Miragon/brand-toolbox/commit/fb61ede170907fd89668642408fc91cb9c9e4b78))


### Bug Fixes

* **hub-template:** tell training hubs to add their repo to the NETLIFY_AUTH_TOKEN org secret ([#359](https://github.com/Miragon/brand-toolbox/issues/359)) ([d107e65](https://github.com/Miragon/brand-toolbox/commit/d107e656daca88c0298030b245d235a63ba4e4b1))

## [0.3.4](https://github.com/Miragon/brand-toolbox/compare/hub-template-v0.3.3...hub-template-v0.3.4) (2026-11-23)


### Bug Fixes

* **deps:** bump the npm group with 4 updates ([#313](https://github.com/Miragon/brand-toolbox/issues/313)) ([09a17a9](https://github.com/Miragon/brand-toolbox/commit/09a17a95ed4220f4cf88c1b90dd26240048da19e))
* **hub-template:** show the sign-in error in the tokens.json status style ([#318](https://github.com/Miragon/brand-toolbox/issues/318)) ([0e7f14e](https://github.com/Miragon/brand-toolbox/commit/0e7f14e4eb17edb3e8a90bdc48d93888477078d4))

## [0.3.3](https://github.com/Miragon/brand-toolbox/compare/hub-template-v0.3.2...hub-template-v0.3.3) (2026-11-19)


### Bug Fixes

* **hub-template:** draw the sign-in page in the Miragon brand ([#304](https://github.com/Miragon/brand-toolbox/issues/304)) ([f808562](https://github.com/Miragon/brand-toolbox/commit/f80856226cc6e30b0df4b5885c014be62f3ef59a))
* require the Node versions the decks and docs sites actually need ([#305](https://github.com/Miragon/brand-toolbox/issues/305)) ([fc0cca2](https://github.com/Miragon/brand-toolbox/commit/fc0cca2480c6d505280f4097b11b01f52b37f227))

## [0.3.2](https://github.com/Miragon/brand-toolbox/compare/hub-template-v0.3.1...hub-template-v0.3.2) (2026-11-19)


### Bug Fixes

* **hub-template:** link the start pages to the pages of their own language ([#299](https://github.com/Miragon/brand-toolbox/issues/299)) ([5c3ce1d](https://github.com/Miragon/brand-toolbox/commit/5c3ce1ddfe3350ab74ae3063a3193e2f966df35f))

## [0.3.1](https://github.com/Miragon/brand-toolbox/compare/hub-template-v0.3.0...hub-template-v0.3.1) (2026-11-19)


### Bug Fixes

* point every package at the renamed repository Miragon/brand-packages ([#292](https://github.com/Miragon/brand-toolbox/issues/292)) ([ed1249c](https://github.com/Miragon/brand-toolbox/commit/ed1249c9a1e7e3e861eff5beb5b220cd5df284fa))
* point every package at the renamed repository Miragon/brand-toolbox ([#294](https://github.com/Miragon/brand-toolbox/issues/294)) ([636b225](https://github.com/Miragon/brand-toolbox/commit/636b2258e52c925df113e4e1ba0a21a6d9b4488c))

## [0.3.0](https://github.com/Miragon/slidev-deck-template/compare/hub-template-v0.2.1...hub-template-v0.3.0) (2026-11-10)


### Features

* **hub-template:** deploy the hub to production only on releases ([#246](https://github.com/Miragon/slidev-deck-template/issues/246)) ([92b306e](https://github.com/Miragon/slidev-deck-template/commit/92b306e91af6a8263322cdea457a50719901fd0a))

## [0.2.1](https://github.com/Miragon/slidev-deck-template/compare/hub-template-v0.2.0...hub-template-v0.2.1) (2026-10-12)


### Bug Fixes

* **hub-template:** serve the deck at /deck/ so it does not clash with the Slides page ([#214](https://github.com/Miragon/slidev-deck-template/issues/214)) ([b5d6a17](https://github.com/Miragon/slidev-deck-template/commit/b5d6a1799461a94c42664ca961d9708062e1012c))

## [0.2.0](https://github.com/Miragon/slidev-deck-template/compare/hub-template-v0.1.1...hub-template-v0.2.0) (2026-10-12)


### Features

* **hub-template:** show the Slidev deck on the Slides page of the hub ([#212](https://github.com/Miragon/slidev-deck-template/issues/212)) ([d5a2cac](https://github.com/Miragon/slidev-deck-template/commit/d5a2cacfd5d359ef465066b0f53e3ade198217f3))

## [0.1.1](https://github.com/Miragon/slidev-deck-template/compare/hub-template-v0.1.0...hub-template-v0.1.1) (2026-10-12)


### Bug Fixes

* **hub-template:** tell about the Netlify base directory, the default user and secret changes ([#207](https://github.com/Miragon/slidev-deck-template/issues/207)) ([72a5f2d](https://github.com/Miragon/slidev-deck-template/commit/72a5f2de528334e84d682d97628ee35b281ccc85))

## 0.1.0 (2026-10-09)


### Features

* **hub-template:** scaffold a training hub with sign-in via create-deck --hub ([#203](https://github.com/Miragon/slidev-deck-template/issues/203)) ([de3c99c](https://github.com/Miragon/slidev-deck-template/commit/de3c99c000cba53fff0e6c3182cde3d84d14bc5d))
