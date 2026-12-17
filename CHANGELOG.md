# CHANGELOG

<!-- version list -->

## v2.17.0 (2026-12-17)

### Chores

- Sweep remaining state
  ([`e3df6fb`](https://github.com/Callosemic/sutram/commit/e3df6fbf500371f634656d79fb55a97facefb4c0))

### Features

- **offline**: Keep edits and bootable builds through flaky networks
  ([`4729c0d`](https://github.com/Callosemic/sutram/commit/4729c0d526e946c27e041181eb0008ffb056ff59))


## v2.16.0 (2026-12-12)

### Chores

- Sweep remaining state
  ([`a213896`](https://github.com/Callosemic/sutram/commit/a213896527da49bd1f4b700019aeebda446f54eb))

- **testing**: Declare the unit test command for the Tests tab
  ([`e8a99d7`](https://github.com/Callosemic/sutram/commit/e8a99d773a3545712942678e89e382f85b57a0e4))

### Features

- **shell**: Projection visibility hooks (ADR-0037)
  ([`f601067`](https://github.com/Callosemic/sutram/commit/f6010673aa2a22094e9a0318edbeaa5df7d1459f))


## v2.15.0 (2026-12-06)

### Chores

- **tracker**: Archive old changelog entries; add the SutramApiError changelog epic
  ([`3ae07c1`](https://github.com/Callosemic/sutram/commit/3ae07c1630efb636111052af434b3e3d9bb377d2))

### Features

- **client**: JSON helpers reject with SutramApiError carrying status and body
  ([`9cded71`](https://github.com/Callosemic/sutram/commit/9cded71f528c1195867a39c87a2438e0b0f8347e))


## v2.14.0 (2026-12-01)

### Chores

- Sweep remaining state
  ([`ddea8e5`](https://github.com/Callosemic/sutram/commit/ddea8e551468351a5f69317ea9008791d34699ef))

### Features

- **styles**: Add :host([flex]) flex-column rule to shared styles
  ([`d165acc`](https://github.com/Callosemic/sutram/commit/d165acc2ef22da89daf020011f6ed168bcee6716))


## v2.13.1 (2026-11-27)

### Bug Fixes

- **sutram**: Listeners on the element itself are added once, so moved cards keep their selection
  ([`97ea61c`](https://github.com/Callosemic/sutram/commit/97ea61cf17ced77b3ce920ebb1c463eae18f7f0e))

### Chores

- Sweep remaining state
  ([`d3299f2`](https://github.com/Callosemic/sutram/commit/d3299f2a64b908a1d612448aeaf7590363cde1c3))


## v2.13.0 (2026-11-20)

### Chores

- Sweep remaining state
  ([`2ca8864`](https://github.com/Callosemic/sutram/commit/2ca88644b54b3a56c4b50ae6731c0a2431b6617c))

### Features

- **shell**: Auto diffs show Unified below wide, the deck shows its size, and a tab open off screen
  moves to the column that asks
  ([`0ea0fc3`](https://github.com/Callosemic/sutram/commit/0ea0fc367d8617882de0948de28adfddb2ef598d))


## v2.12.0 (2026-11-20)

### Chores

- Sweep remaining state
  ([`92f92fc`](https://github.com/Callosemic/sutram/commit/92f92fc412863966e3846012b3e6990bd9fbcf89))

### Features

- **layout**: Column bands for every responsive width, tabs that keep their place, remembered diff
  wrap
  ([`3c647d3`](https://github.com/Callosemic/sutram/commit/3c647d3495d0621cd31e8524d1fffc887b7e0677))


## v2.11.0 (2026-11-19)

### Chores

- Sweep remaining state
  ([`53d6f82`](https://github.com/Callosemic/sutram/commit/53d6f8257503466c9a2c71b348c91e459c86f107))

- Sweep remaining state
  ([`201ed9a`](https://github.com/Callosemic/sutram/commit/201ed9a44531cce88f53e4bd7483d3bddc7ee148))

### Features

- **shell**: Add chip-row tab switcher, subtab quick bar, whole-header pan, and keepSelection
  lifecycle
  ([`7dbd3ff`](https://github.com/Callosemic/sutram/commit/7dbd3ffd8e27a770ac4e5978aa17e25f33ac5c87))

- **shell**: Unify column headers, add viewport position bar, and enforce post-drag click
  suppression
  ([`7ad17cb`](https://github.com/Callosemic/sutram/commit/7ad17cbe18cfe7e433d4f9b125b4e5af41aa8a8b))


## v2.10.0 (2026-11-19)

### Chores

- Sweep remaining state
  ([`cd4d2b9`](https://github.com/Callosemic/sutram/commit/cd4d2b98ca17032e7c97d31dc0fd411bf69b2c68))

### Features

- **cards**: Add fit-then-overflow action rows, 720px card width tiers, variant-set split buttons,
  and 900ms action confirmations
  ([`7e975d1`](https://github.com/Callosemic/sutram/commit/7e975d136366d737aca7980fde4d7f4a8420ac63))


## v2.9.0 (2026-11-18)

### Chores

- Sweep remaining state
  ([`5b19935`](https://github.com/Callosemic/sutram/commit/5b19935fb3bad0940aa3b7dea37358bce2efde24))

### Features

- **kernel**: Pluggable backend adapter, adapter-routed offline transport, bounded shell sync
  ([`f011c6e`](https://github.com/Callosemic/sutram/commit/f011c6ebe62568a7cfc145380f3c69384c5db313))


## v2.8.1 (2026-11-13)

### Bug Fixes

- **merge**: Extract patience-anchored three-way text merge module
  ([`04d6cce`](https://github.com/Callosemic/sutram/commit/04d6cce78bcefb159bbd2dc3707e81eb4c0f7807))

- **yenvui**: Sync select value post-render and truncate card titles
  ([`ae783b7`](https://github.com/Callosemic/sutram/commit/ae783b75c111f9b13f67c48c497cc842558544f3))

### Chores

- Sweep remaining state
  ([`3279c1a`](https://github.com/Callosemic/sutram/commit/3279c1a060f1ea6b95cbb51c71648a193cf4a1b3))

### Testing

- **offline**: Add service worker build staging and merge parity tests
  ([`b52ea78`](https://github.com/Callosemic/sutram/commit/b52ea787a471d61ec3de0782c11b957b6f0123fc))


## v2.8.0 (2026-11-10)

### Chores

- Global workspace sweep
  ([`a434d81`](https://github.com/Callosemic/sutram/commit/a434d81be76426a13fd021ff4f220f41a283d1c7))

### Features

- **offline**: Versioned build staging, captive-portal guard, and ESM test loader
  ([`cfa12ef`](https://github.com/Callosemic/sutram/commit/cfa12efea1aaf6cbdb0234fc70f778a54ad543a3))


## v2.7.0 (2026-11-08)

### Chores

- Global workspace sweep
  ([`444c87e`](https://github.com/Callosemic/sutram/commit/444c87e201dc10276f5862a7e01c66bb2b3282ea))

### Features

- **kernel**: Add offline app shell vault, atomic cache overlays, functional store initializers, and
  user column capacity
  ([`2833e80`](https://github.com/Callosemic/sutram/commit/2833e80c408389b4d83f35780bf782cac5896a88))

- **yenvui**: Add interactive markdown link widgets and click events to editor
  ([`acf8b4b`](https://github.com/Callosemic/sutram/commit/acf8b4b7cf98edd3ddedd512fc23a762a972362c))

- **yenvui**: Add interactive markdown link widgets and click events to editor
  ([`5f74a50`](https://github.com/Callosemic/sutram/commit/5f74a50174a7d5d04fcc0eb668be54e496f2ee26))


## v2.6.3 (2026-11-05)

### Bug Fixes

- Tag overflow fix via truncation
  ([`c20605d`](https://github.com/Callosemic/sutram/commit/c20605d4b90789959cce000651b69aecdc8df357))

### Chores

- Directive updates
  ([`eea51a1`](https://github.com/Callosemic/sutram/commit/eea51a192ffc39d421de56b8c4eaa03f72e0fa7c))

- Global workspace sweep
  ([`b8f37c2`](https://github.com/Callosemic/sutram/commit/b8f37c2adc8ae669e2619eb86c23a279dd84914e))

- Sweep remaining state
  ([`e175e47`](https://github.com/Callosemic/sutram/commit/e175e476e2296fe2a658a9765f5be9e69cc026c5))


## v2.6.2 (2026-11-03)

### Bug Fixes

- **substrate**: Apply initial state in bindStore, declare card filename, and enforce whole-tag
  property linting
  ([`9c1518b`](https://github.com/Callosemic/sutram/commit/9c1518b80ed5fb02298d3bffda272d8abb98f8d9))

### Chores

- Sweep remaining state
  ([`cb39b3f`](https://github.com/Callosemic/sutram/commit/cb39b3fc101024351fb85f107fdb8092888a5ff8))


## v2.6.1 (2026-11-03)

### Bug Fixes

- Minor column width quirk
  ([`214558e`](https://github.com/Callosemic/sutram/commit/214558e557df48399e1f645bc1eb8663eb5ab110))

### Chores

- Sweep remaining state
  ([`1cc9525`](https://github.com/Callosemic/sutram/commit/1cc9525f5e5a2c12cffb646196a60326c3cbcfd6))


## v2.6.0 (2026-11-03)

### Chores

- Global workspace sweep
  ([`6b5922d`](https://github.com/Callosemic/sutram/commit/6b5922dbd91d9174c80d1f62c3a85470f8b35e1d))

- Sweep remaining state
  ([`234e6e8`](https://github.com/Callosemic/sutram/commit/234e6e8295abdd3096b669d9f814245beed8bed8))

### Features

- **substrate**: Introduce zero-css lego layout primitives, semantic token parameterization,
  sutram-composer, and adr-0029 language descriptors
  ([`a4f44c9`](https://github.com/Callosemic/sutram/commit/a4f44c98247a5c075760657e827571e993826798))


## v2.5.0 (2026-10-29)

### Chores

- Sweep remaining state
  ([`e62c822`](https://github.com/Callosemic/sutram/commit/e62c822e96fa3c2bf8ce5096d03b1750a30a355a))

- **tests**: Add test vectors for combobox, target binding, and dynamic settings schemas
  ([`8aa0910`](https://github.com/Callosemic/sutram/commit/8aa0910d866a24be2e63aad899486186406c44af))

### Features

- Add SutramCombobox, SutramTargetBinding, dynamic settings options, and service worker dev cache
  bypass
  ([`3678975`](https://github.com/Callosemic/sutram/commit/36789752d5cf49057435e76e9fac910266101cc9))


## v2.4.0 (2026-10-29)

### Bug Fixes

- Bidirectional popover collision flip, icon margin normalization, and textarea min-height token
  ([`8d7adf4`](https://github.com/Callosemic/sutram/commit/8d7adf47a64b0bd26dfbb24e63c9b496415c4f23))

- **inputs**: Enforce minRows floor and empty-state baseline height in SutramTextarea auto-sizing
  ([`7295ced`](https://github.com/Callosemic/sutram/commit/7295ced6b2b35383fe697a0447200c595b7b232a))

### Chores

- Global workspace sweep
  ([`c9cd373`](https://github.com/Callosemic/sutram/commit/c9cd373fd5dc01ca6613ddc07895ad3f57a69234))

- Global workspace sweep
  ([`71b4bb3`](https://github.com/Callosemic/sutram/commit/71b4bb3c295cc7b44c6b933984466f14224df36f))

- Integrate CI battery workflow, harden fitness rules, and expand contract test suites
  ([`9e594c5`](https://github.com/Callosemic/sutram/commit/9e594c5f2368c32020b51bae1bf5ce653601256b))

### Features

- Pluggable chassis provider contract, sutram ui adapter, dag tree primitive, and kernel entrypoint
  ([`b80738f`](https://github.com/Callosemic/sutram/commit/b80738f62df9e7afa6794c6e304c098e948435b4))

- **yenvui**: Establish autonomous chassis provider entrypoint, form input primitives, and decouple
  upward kernel dependencies
  ([`9c5a15c`](https://github.com/Callosemic/sutram/commit/9c5a15cd33982a773a4581b8f920c3b1868a6867))

### Testing

- Add top-layer popover anchoring test vectors and refine code index placeholder fitness rule
  ([`798e954`](https://github.com/Callosemic/sutram/commit/798e954f865e4344e71965165ed662ccdc809f51))


## v2.3.0 (2026-10-26)

### Chores

- Global workspace sweep
  ([`036fd24`](https://github.com/Callosemic/sutram/commit/036fd24295803a3c7ecd51e6b3ed204c0fc77716))

- Global workspace sweep
  ([`810e682`](https://github.com/Callosemic/sutram/commit/810e68292c6742922506755f041d292c3aa0836a))

- Global workspace sweep
  ([`ca49774`](https://github.com/Callosemic/sutram/commit/ca49774a565a0f3f1bdb54eb8586417568d89ab2))

- Global workspace sweep
  ([`9c87c4d`](https://github.com/Callosemic/sutram/commit/9c87c4dd7bd4300e684923548c1c6cf52cf5741b))

- **audit**: Enforce body scroll lock fitness rule, expand registry unit tests, and resolve adr
  index placeholders
  ([`50fb7ea`](https://github.com/Callosemic/sutram/commit/50fb7ea1cbeeb5e14b33685cb24700f901ac258d))

### Features

- Add StoreRegistry scope transitions, three-way text merge, CodeMirror viewport preservation, and
  modular fitness test suite
  ([`c98fe26`](https://github.com/Callosemic/sutram/commit/c98fe26a3b24b012b129548a20d2438c17fca694))

- Declarative settings form engine, configuration registry hooks, and clean native esm loading
  ([`fbb9e6c`](https://github.com/Callosemic/sutram/commit/fbb9e6cfea179320742060c346f53ba5cdfd8f86))

- Generational Projection Pooling, Debounced Store Persistence, Lazy LRU Caching, and Worker
  Fast-Path
  ([`9a79873`](https://github.com/Callosemic/sutram/commit/9a79873de1ebeb797e16781d745789fd21723f9d))

- Introduce multi-window popout lifecycle, broadcast IPC, declarative job runner, and input
  standardization
  ([`3dce595`](https://github.com/Callosemic/sutram/commit/3dce59505b866fc2c1528323c9002a8b539edb28))

- **kernel**: Implement StoreRegistry scoping, three-way text merge, projection rekeying, and
  sub-tab menus
  ([`2c89cc6`](https://github.com/Callosemic/sutram/commit/2c89cc69f61145ead4e5c462bf26efc5613824ab))

- **kernel**: Introduce spatial drag HUD, CSS mask icon engine, custom editor resolution, and
  offline write-through caching
  ([`99f559f`](https://github.com/Callosemic/sutram/commit/99f559fe943d08431006ece547957e5d077e2655))

- **yenvui**: Add declarative job runner property bindings to YenvuiAsyncBtn
  ([`4055256`](https://github.com/Callosemic/sutram/commit/40552565ee9c30df71f2a2428673ed8be9c782fc))

- **yenvui**: Implement root viewport physics guard, kinetic throw engine, and chassis overscroll
  containment
  ([`3b0563d`](https://github.com/Callosemic/sutram/commit/3b0563daf671bd75926a8a07cc9a6739a6deb517))

- **yenvui**: Minimal editor diffing, prose writing engine, and webkit layout hardening
  ([`0673467`](https://github.com/Callosemic/sutram/commit/0673467cb55843c3e299e56a169c054054c5f43f))

- **yenvui**: Window close button, markdown tag completion defense, font ligature suppression, and
  innerHTML eradication
  ([`3372bef`](https://github.com/Callosemic/sutram/commit/3372bef1542146b085581c36a34bf1cb824ff823))


## v2.2.0 (2026-10-15)

### Chores

- Global workspace sweep
  ([`84b2076`](https://github.com/Callosemic/sutram/commit/84b20760b859ce9dff6fd6df0ee1691640cd0326))

- Global workspace sweep
  ([`b4fac68`](https://github.com/Callosemic/sutram/commit/b4fac687bf115cd447295f333957e9f881d9c564))

- Global workspace sweep
  ([`e827fa5`](https://github.com/Callosemic/sutram/commit/e827fa58697e48ac8f4e9e2c58fbfb34e74ad913))

### Features

- Implement spatial report projection, mru focus backstack, and worker broker
  ([`4529101`](https://github.com/Callosemic/sutram/commit/45291011377074b0e221df9fcabcef3cd987bd09))

- Implement spatial report projection, mru focus backstack, and worker broker
  ([`f540442`](https://github.com/Callosemic/sutram/commit/f540442759dad500b24378c604dce43bfeb23703))

- Introduce popout shell variant, shallow equal subscriptions, auto-aligning overlays, and decoupled
  host hooks
  ([`e6f9889`](https://github.com/Callosemic/sutram/commit/e6f9889cb8d57f6a4a342082f3a5777b65c1b4c1))

- **yenvui**: Add kinetic diff-viewer primitive, LCS diff-utils, and decouple theme observation
  ([`63603a0`](https://github.com/Callosemic/sutram/commit/63603a0313b96e4e1f462ac4789ab2ef40704c22))

- **yenvui**: Elevate dropdown overlays to top-layer popover api and standardize spatial geometry
  tokens
  ([`5819856`](https://github.com/Callosemic/sutram/commit/581985608c6f44f3bb62ed0b8d9a6cc8954a8e64))

### Refactoring

- Consolidate header css, deduplicate primitive imports, and codify zero prototype mutation
  guardrail
  ([`ef0ba29`](https://github.com/Callosemic/sutram/commit/ef0ba29c919b4273772ee2aa6fbb4f4417287190))


## v2.1.0 (2026-10-10)

### Chores

- Global workspace sweep
  ([`3f451b7`](https://github.com/Callosemic/sutram/commit/3f451b71ccaba4ee49e890b25a74a5544f72da8c))

- Global workspace sweep
  ([`b7fd941`](https://github.com/Callosemic/sutram/commit/b7fd94188b7e68ddb55fca41ad71612fd8b8efc1))

- Update semantic_release config in pyproject.toml [skip ci]
  ([`53965f9`](https://github.com/Callosemic/sutram/commit/53965f909728038d670c973e48dc17437c9d73f3))

### Features

- **sutram**: Introduce dynamic spatial layout ratios, Web Worker search engine, and Light-DOM BEM
  style substrate
  ([`5d2fd0f`](https://github.com/Callosemic/sutram/commit/5d2fd0f2c1199860b4a17fd74646eb4bda9a4b9d))

- **sutram**: Introduce dynamic spatial layout ratios, Web Worker search engine, and Light-DOM BEM
  style substrate
  ([`8b1577b`](https://github.com/Callosemic/sutram/commit/8b1577bbf13556101225266493d8504b2677f8f4))

### Refactoring

- **sutram**: Integrate native yv-icon component, replace DOM pool with Lit node maps, and introduce
  virtualized list
  ([`9c8efbd`](https://github.com/Callosemic/sutram/commit/9c8efbd2e2431d34b9e8833833e0c5d842d3b579))

- **sutram**: Integrate native yv-icon component, replace DOM pool with Lit node maps, and introduce
  virtualized list
  ([`a6e20ec`](https://github.com/Callosemic/sutram/commit/a6e20ecb72ef43bbe0653c4c8e8475ba556f8121))


## v2.0.0 (2026-10-06)

### Chores

- Code index
  ([`7c2f760`](https://github.com/Callosemic/sutram/commit/7c2f76055d00cd4ffd9577e59d4e5dd345a7715b))

- Docs
  ([`eb087e7`](https://github.com/Callosemic/sutram/commit/eb087e7eaa6d60e6801f453aebf5894199f02b88))

- Docs
  ([`34a5b8a`](https://github.com/Callosemic/sutram/commit/34a5b8a593119efbec7d0a38497ea9b89f6dba2b))

- Global workspace sweep
  ([`80c81e9`](https://github.com/Callosemic/sutram/commit/80c81e98888ddb7a3de51c8a0b20914a7ed1958c))

- Global workspace sweep
  ([`0e26143`](https://github.com/Callosemic/sutram/commit/0e26143e16cf921f7581c0538994b284ad0f4442))

- Global workspace sweep
  ([`25eb29f`](https://github.com/Callosemic/sutram/commit/25eb29fba09f66ce989a23be6a5fe54ae221a687))

- Global workspace sweep
  ([`272ee3f`](https://github.com/Callosemic/sutram/commit/272ee3f19c6185a7ee2aef7d717700f0bb2286f2))

- Global workspace sweep
  ([`652b550`](https://github.com/Callosemic/sutram/commit/652b550099a8592e44c6891533abda4155edf41d))

### Features

- Floating window projection layer, tri-level persistence schema, and action middleware
  ([`5f29fcd`](https://github.com/Callosemic/sutram/commit/5f29fcdf43ee98252b886ed8f6a79ba464eca92d))

- Floating window projection layer, tri-level persistence schema, and action middleware
  ([`5615321`](https://github.com/Callosemic/sutram/commit/5615321660c745d4df4fd659039aca9d4203076b))

- **kernel**: Add native file sharing utility and support synchronous selection batch actions
  ([`5092b2a`](https://github.com/Callosemic/sutram/commit/5092b2a35a32ad2d151a154c1826d6981a00cf1e))

- **sutram**: Introduce 3-column spatial layout engine, DOM projection pool, and unified gesture
  physics
  ([`fe07df7`](https://github.com/Callosemic/sutram/commit/fe07df7bbbb37afc6c1952cc84c7d7cd39e6952e))

- **sutram**: Introduce 3-column spatial layout engine, DOM projection pool, and unified gesture
  physics
  ([`aeb4c7b`](https://github.com/Callosemic/sutram/commit/aeb4c7b4d01573e6cab9356f0cca028dafba52c9))

### Refactoring

- Introduce SutramContextMixin, direct primitive inheritance, and grid-constrained window
  projections
  ([`35f5f8f`](https://github.com/Callosemic/sutram/commit/35f5f8ff992379ebf4ee41d3aab8d0b6559b5994))

- Introduce SutramContextMixin, direct primitive inheritance, and grid-constrained window
  projections
  ([`1a515da`](https://github.com/Callosemic/sutram/commit/1a515da0c4679481018b59ddb8fd862bb7d7a9e2))

- **yenvui**: Centralize theme mutation observer into YenvuiBase and add offline sync states
  ([`4314677`](https://github.com/Callosemic/sutram/commit/43146770cab83acb3d0d13562ca23d8ac9a044c2))


## v1.0.0 (2026-09-24)

### Bug Fixes

- **yenvui**: Suppress accordion click expansion on single item card groups
  ([`1fe63d8`](https://github.com/Callosemic/sutram/commit/1fe63d885037a733a2148e10daa357beb8a47923))

### Chores

- Code index
  ([`bec6267`](https://github.com/Callosemic/sutram/commit/bec6267deac2fb6e119d7402d49a2f40bae3a6cf))

- Global workspace sweep
  ([`922c655`](https://github.com/Callosemic/sutram/commit/922c65559ec6766f14cfcdc2b8513126b7d18523))

- Global workspace sweep
  ([`337374a`](https://github.com/Callosemic/sutram/commit/337374ac1d7d5ca2016252cab13db7604154eb61))

- Global workspace sweep
  ([`9792b8e`](https://github.com/Callosemic/sutram/commit/9792b8ee9c105994ff706f8a75dd0ee463c81c6a))

- Global workspace sweep
  ([`8938d58`](https://github.com/Callosemic/sutram/commit/8938d586d14b842c7732d54c43adc606717779b5))

- Global workspace sweep
  ([`b08ee4c`](https://github.com/Callosemic/sutram/commit/b08ee4cc97807b1c7d2ab955f791f1372dab1d7c))

- Global workspace sweep
  ([`372106d`](https://github.com/Callosemic/sutram/commit/372106dd779fd0d917492dd62a68ac7f38a9b844))

- Global workspace sweep
  ([`b1edeab`](https://github.com/Callosemic/sutram/commit/b1edeabe85322b19da833fa09fae30f3f7d04315))

- Global workspace sweep
  ([`0677d1b`](https://github.com/Callosemic/sutram/commit/0677d1bdf6f831709f9c8266113eb28006f56cad))

- Global workspace sweep
  ([`a61d805`](https://github.com/Callosemic/sutram/commit/a61d805304242ee6cb36338b8996768f6efd9dfb))

- Global workspace sweep
  ([`bfce4e1`](https://github.com/Callosemic/sutram/commit/bfce4e1f1bb9635e6ba21b5f52969e951fedd7e4))

- Global workspace sweep
  ([`b1cff61`](https://github.com/Callosemic/sutram/commit/b1cff611722e751037efc7fab9738ea29e3df47c))

- Global workspace sweep
  ([`51d5198`](https://github.com/Callosemic/sutram/commit/51d51983e0594d52a9d58c31562bbc6841fa1523))

- Global workspace sweep
  ([`9afa0f9`](https://github.com/Callosemic/sutram/commit/9afa0f9f621001cf52c575525d678a7bf8ad7f74))

- Global workspace sweep
  ([`590c634`](https://github.com/Callosemic/sutram/commit/590c63402bed4710ea0d39cdab2f4e3cd3c26128))

- Global workspace sweep
  ([`a6ad125`](https://github.com/Callosemic/sutram/commit/a6ad125d5bb346b0858f0f009cffd098782d5b39))

- Global workspace sweep
  ([`5c897ad`](https://github.com/Callosemic/sutram/commit/5c897ad70881ff6ba9c14ce16ea0c3b436e2d68f))

### Features

- Add board, column, tag, and label primitives, synchronize editor loading, and improve modal
  stacking
  ([`376e8d2`](https://github.com/Callosemic/sutram/commit/376e8d2c1fd3947d7c6399ceb894d3e7c7874923))

- Decouple Sutram micro-kernel from inSetu domain, implement duck-typed card selection physics, and
  enhance offline IndexedDB with LRU eviction and cross-tab locks
  ([`26e57fc`](https://github.com/Callosemic/sutram/commit/26e57fc2165789f0aa7ceea2c5461b7f158b6afd))

- Enhance offline network hysteresis, abort handling, toast popover stacking, and stale card visuals
  ([`8a348d9`](https://github.com/Callosemic/sutram/commit/8a348d93ffe832996cfa428723edfd56a6a8abe4))

- Enhance offline network hysteresis, abort handling, toast popover stacking, and stale card visuals
  ([`e529e3e`](https://github.com/Callosemic/sutram/commit/e529e3e8bc5eb237aa62acbac2ba77512d80c0c3))

- Implement offline backoff yielding and sequential job chaining in poller
  ([`589b01f`](https://github.com/Callosemic/sutram/commit/589b01fcd8f52dad0705240d2292eac8bf1b8df1))

- Standardise bare specifiers for codemirror in yenvui editor and add active button and writing mode
  support
  ([`b216a76`](https://github.com/Callosemic/sutram/commit/b216a76577735b4bb07da947227d58eed09b60ed))

- **offline**: Add deleteVFSBlob method to SutramDB micro-kernel
  ([`4d72c1b`](https://github.com/Callosemic/sutram/commit/4d72c1b569fe194fdc972775706f42673346daa2))

- **offline**: Introduce offline micro-kernel, metronome visibility backoff, and accordion deck
  physics
  ([`a806ae4`](https://github.com/Callosemic/sutram/commit/a806ae4b6213f9818e064604670d4a4a41b2ffa6))

- **primitives**: Standardize settings modal inputs and support scrollable entity actions
  ([`2f9bc11`](https://github.com/Callosemic/sutram/commit/2f9bc1106e0b379286953a945f36d260b704c901))

- **utils**: Add coalescedAsync helper for deduplicating concurrent async calls
  ([`a0f0d61`](https://github.com/Callosemic/sutram/commit/a0f0d61ee5dc54a9c3c94c853504e7e1d1c8dd9f))

- **yenvui**: Add transparent backdrop property to modal primitive and generic settings
  ([`33cd025`](https://github.com/Callosemic/sutram/commit/33cd0258aa5dc2ccc4bd0467b2527e4e7ca22c35))


## v0.1.1 (2026-08-11)

### Bug Fixes

- Resolve select option state binding in settings modal and add apache-2.0 license
  ([`4713bcd`](https://github.com/Callosemic/sutram/commit/4713bcd3df59a0e78fc61bfe4e0c5cae759be161))

### Chores

- Global workspace sweep
  ([`fe6efde`](https://github.com/Callosemic/sutram/commit/fe6efde3276639433f36ca94802906c076bda740))

- Global workspace sweep
  ([`5a1281d`](https://github.com/Callosemic/sutram/commit/5a1281d616d2832a6a4a23224a6b282a9eddf249))

- Global workspace sweep
  ([`609c14b`](https://github.com/Callosemic/sutram/commit/609c14b2d273f950ca4e738ab18f419eddaee744))

- Update semantic_release config in pyproject.toml [skip ci]
  ([`61d0c9b`](https://github.com/Callosemic/sutram/commit/61d0c9b3a0d6d72257e6264127ba6f2814d37dfb))

- Update semantic_release config in pyproject.toml [skip ci]
  ([`f61bf3f`](https://github.com/Callosemic/sutram/commit/f61bf3fbf9d9364e83f160f6ff3de74b82318e0c))

### Documentation

- Code index update
  ([`05d2726`](https://github.com/Callosemic/sutram/commit/05d2726dc1ad2d9e8ec74660278671c226809bd2))

- Refresh
  ([`1ed444a`](https://github.com/Callosemic/sutram/commit/1ed444aed407ede1b555156bcfc0c2d783e7268f))

- Update CODE_INDEX.md with pyproject.toml and resolve missing comment placeholders
  ([`77600a9`](https://github.com/Callosemic/sutram/commit/77600a98c50f5242ce1a9dff9fb9b4efec4f04ae))

### Refactoring

- **yenvui**: Refine action tray translucent styling and remove legacy pointer long-press handlers
  ([`ae3012b`](https://github.com/Callosemic/sutram/commit/ae3012bbdd340912949e06f788d29e4ff7a04b2f))


## v0.1.0 (2026-08-07)

- Initial Release
