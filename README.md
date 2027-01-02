# IOT Warehouse

IOT Warehouse is a hardware catalog that runs locally in your web browser. A Node.js server stores your data in SQLite and files on your computer. Keep development boards, sensors, displays and actuators alongside their datasheets, photos and version-specific specifications. When you need to check a rating or pin assignment, expand the value to see where it came from.

![Catalog illustrations of the Feather RP2040, RP2040 Shim and PoE FeatherWing](docs/component-art.png)

See the [project integration diagram](docs/project-integrations.md) for current connections and proposed pin-map and lighting workflows.

## Platform support

The browser interface and local server are designed to run on macOS, Windows and Linux. Development and testing have been on macOS. Windows and Linux are untested.

The **Open** action for saved attachments currently uses the macOS `open` command. On other platforms, use the source link when available or open the saved file from the workspace directory.

## Quick start

Use Node.js 24.13.1 and npm. If you use nvm, run `nvm use` from the repository root to select the version in [`.nvmrc`](.nvmrc).

```sh
npm ci --ignore-scripts
npm start
```

Open [IOT Warehouse](http://127.0.0.1:4317). The first run creates a workspace with 23 starter components. Press **Ctrl+C** in the terminal to stop the server.

`npm start` builds the interface and starts a local server. Node 24 may print an experimental SQLite warning. Once dependencies are installed, you can browse and edit the catalog offline. Opening external references and downloading files require a connection.

## Explore the catalog

Try finding a light sensor in the starter catalog.

1. On **Dashboard**, choose **I²C** in the Tags panel. The number beside each tag counts active components that use it.
2. In **Catalog**, type `lux` in **Filter by tags** and press **Enter**. Each additional tag narrows the results. You can combine tags with a category and a text search.
3. Open **Ambient Light Sensor** and expand the I²C address on **Overview**. The row shows the source and review status.
4. Select **Catalog** in the breadcrumb to return to the filtered results. The URL keeps your filters, selected component, hardware version and tab across refreshes.

## Starter catalog

IOT Warehouse owns and maintains the [starter components](src/data/seed.ts), [hardware profiles](src/data/profiles.ts), [starter assemblies](src/data/assemblies.ts) and [build templates](src/shared/builds.ts). Update these definitions directly in this repository.

New workspaces start with a local copy of the catalog. Existing workspaces keep their own records. Startup upgrades untouched revision 1 profiles for the Feather RP2040, RP2040 Shim and PoE-FeatherWing. Edited or cleared sheets and other revisions are preserved. Other starter changes do not refresh existing records automatically.

## Plan a build

Open **Workbench** and select **Baseline** (Feather RP2040) or **Slim** (RP2040 Shim). Both pair the board with the Silicognition PoE-FeatherWing. Choose **New Baseline build** or **New Slim build** to copy a template, or **New build** to start empty. Each action immediately creates an independent record in the local SQLite workspace. Names use the first available number for each prefix, such as **New Build 1** or **New Baseline Build 2**.

Build changes save automatically, including additions from Catalog and edits that create connection conflicts. Use the pencil beside a build or assembly instance name, then **Save** (Enter) or **Cancel** (Escape).

The editor and saved build list show **Needs attention** when a board is missing, a required input is unassigned or a connection conflicts. Unused board pins and disabled optional inputs are fine. **Valid** means a board is present, required connections are assigned and the planner found no conflicts. Check **Unknown** results separately before wiring.

Each v1 template pins both catalog revisions to `1`. New selections in Catalog and Workbench default to the last revision added. Select another revision explicitly to override it. New catalog revisions leave saved builds unchanged.

Both templates assume a closed SJCS jumper and open SJIRQ jumper with polling. **Use D12** reserves the optional interrupt line in the plan. It does not change the hardware. Deleting a build keeps its catalog components.

### Try the connection map

On [Slim](docs/rp2040-shim.md), GP10 is the SPI clock, D10 selects Ethernet on GP21 and D12 maps to GP14. The MAC EEPROM shares GP16 and GP17.

Add **Ambient Light Sensor** and **Temperature and Humidity Sensor** to a copy of **Baseline**. With the starter profiles, the BH1750 shares SDA and SCL with the Wing’s MAC EEPROM at `0x50`. Check the proposed `0x23` address against the module’s ADDR setting. The DHT22 gets the first free reviewed digital pin, normally D4 / GP6. GP10 is reserved for chip select and hidden from the GPIO selector.

The map follows the selected revisions’ **Edit specifications** fields. Component numbers identify each instance. Reopen a saved build to review its connections against the current specifications.

| Specification | Format used by the planner |
| --- | --- |
| Host | Choose the Development boards category. Under Pin mapping, enter comma-separated signal pins such as `D4 GP6, D10 GP10`. Labels sharing one GPIO use one resource. |
| Bus | Use a single interface of each type. Enter host mappings such as `SDA GP2, SCL GP3` and module signals `SDA, SCL`. SPI uses SCK, MOSI and MISO. Mark both sides shared to share lines. UART pairs TX with RX. |
| I²C address | Enter one 7-bit value such as `0x50` or alternatives such as `0x23 or 0x5C`. Select the physical address in the build. |
| Exclusive pin | Use a GPIO row with a fixed header label such as `D10` or a Digital bus row with a single signal such as `DATA` for an assignable pin. Mark a jumper-controlled GPIO optional. |
| Electrical limits | A reviewed host Regulator output is compared with the module Supply voltage range. Select External supply to leave that check unknown. Maximum output voltage on the module and Maximum input voltage on the host check only the module-to-host voltage ceiling. |

A pass covers only the stated check. Verify actual hardware, external power, current draw, bidirectional signaling and any unsupported interfaces separately. The planner does not estimate remaining current or automatically choose between multiple host buses.

## Reuse an assembly

Open **Catalog → Assemblies** to group components by function. Choose **New assembly**, name it, then add components and select their revisions. Add a component more than once to assign separate roles. Use **Edit revision** to rename the assembly or its member roles without changing the revision number. Edits update every saved build using that revision. The dialog lists affected builds. If a change causes a connection conflict, no builds or assembly changes are saved. **New revision** creates a separate version and leaves existing builds on their selected revision.

From the Build Editor, choose **Add component from catalog → Assemblies**. Select a revision, enter a **Name in build** such as “Counter lights” and choose **Add to build**. You can use the same assembly several times. Rename or remove each use in the Build Editor. Each use keeps its own name, GPIO assignments, addresses and optional pins. Edit the assembly revision to change shared membership, roles, hardware revisions and supply settings. Components added before links were recorded remain independent.

**Lighting · Tunable White + Red** includes three MOSFET PWM dimmers (Warm, Cool and Red), a tunable white strip and a red strip. Set up the lighting connections below before relying on the voltage checks.

### Trace an LED strip supply

1. In **Catalog → Assemblies → Edit revision**, choose a **Load power input (VIN)** for each MOSFET dimmer. The global choices are **12V**, **24V** and **PoE**. PoE uses the [FeatherWing’s nominal USB output](https://silicognition.com/Products/poe-featherwing/) only when one selected Wing has a reviewed voltage. Otherwise the voltage stays unknown.
2. Connect each strip input (**Warm**, **Cool** or **Red**) to a distinct dimmer output. In **Build Editor**, assign each **PWM signal input (PWM/CTRL)** to a separate PWM-capable development board GPIO. The GPIO controls brightness. VIN supplies the strip through the dimmer.
3. In **Build Editor**, leave each inherited selector on **Assembly** to follow its default, or choose another setting for this installation. Choose **Unassigned** to clear a connection. Each use of an assembly resolves its own dimmers.
4. Review **Connection checks** for the selected source → dimmer → channel. The planner assumes a switched DC load with no voltage conversion. It checks the strip and dimmer voltage ratings separately. The starter dimmer rating is unreviewed. A strip voltage match does not verify current capacity, GPIO PWM capability, actual wiring or electrical safety.

## Add a component

Choose **Add component** and enter a name and category. Use **Unclassified** if you’re still identifying the part. Enter the manufacturer and part number separately so both remain searchable. Use **Save & add another** for batch entry.

| Where | What you can record |
| --- | --- |
| **Overview** | Description, tags, electrical ratings, dimensions, interfaces, pin assignments, capabilities and technical notes |
| **Overview → Add specifications** | Measurements with units and ranges, custom fields, required or optional dependencies and links to other components |
| **Photographs** | Product photos, board views, pinouts and a cover image |
| **Documents** | Datasheets, schematics, manuals and links to external references |

New components start at hardware version **1**. Use **Add version** when the hardware changes. Each version has its own specifications and notes. Attachments can be shared across versions or limited to one.

### Review a specification

Attach the reference first. In **Edit specifications**, select the source, enter a page or section, and mark the value **Verified** after checking it. Editing a value, changing its source URL or selecting a different file version clears the review.

- **Verified** means every recorded specification for the selected hardware version has been source-checked.
- **Partial** means some specifications have been checked.
- **Unverified** means none have been checked.

A review covers the cited source only. Starter entries include reseller listings and module-family references. Check the exact hardware variant before wiring it. Illustrations are for identification. The [connection map](#try-the-connection-map) checks only a subset of electrical limits.

### Manage files and backups

Use **Edit attachments** to upload a PDF, JPEG, PNG or WebP file. The limit is 16 MiB per file and 48 MiB per encoded request. You can save a link alone or download a local copy from a direct public HTTPS URL without redirects.

Identical files share storage. Uploading a replacement creates a new file version. Other attachments keep their selected version until you change it.

**Archive** hides a component from the active catalog and allows you to restore it. Permanent deletion removes the record and its associations. Stored file histories remain on disk. Unlink referenced components or documents before removing them.

## Local storage

The app listens on `127.0.0.1` and keeps workspace data outside the repository by default.

| Setting | Default | Purpose |
| --- | --- | --- |
| `WAREHOUSE_HOME` | `Documents/IOT Warehouse` under your home directory | Workspace directory containing `warehouse.sqlite`, documents and images |
| `PORT` | `4317` | Local HTTP port |

To try a separate workspace without changing your usual catalog, run the commands for your shell from the repository root.

**Bash or Zsh**

```sh
WAREHOUSE_HOME="$HOME/IOT Warehouse Demo" PORT=4318 npm start
```

**PowerShell**

```powershell
$env:WAREHOUSE_HOME = Join-Path $HOME 'IOT Warehouse Demo'
$env:PORT = '4318'
npm start
```

Open [the demo workspace](http://127.0.0.1:4318). The PowerShell settings persist in the current terminal session. Open a new terminal to return to the defaults.

**Back up the whole workspace.** Stop the server and copy the directory, including its files and database. Keep backups private and check whether a cloud service syncs your workspace directory. For a restore, point `WAREHOUSE_HOME` at a copy of the backup and verify it before replacing any existing data.

## Development

The interface uses React, TypeScript, Vite and Tailwind CSS. The server uses Node’s built-in HTTP and SQLite modules.

### Source layout

- [src/client/](src/client/) contains the React entry point, shared styles and the art, catalog and Workbench folders.
- [src/server/](src/server/) handles HTTP requests, SQLite storage, files and validation.
- [src/shared/](src/shared/) holds the models, routes and build rules used by both the browser and server.
- [src/data/](src/data/) defines the starter catalog and technical profiles.

### Live development

Run `npm run dev` and open [the development server](http://127.0.0.1:4318). Vite updates CSS in place and React Fast Refresh preserves component state across compatible edits. Restart the command after server changes.

The development server uses a new temporary workspace on each start. Set `WAREHOUSE_HOME` to reuse a development workspace and `PORT` to change the port. The Node API and Vite share one loopback address.

### Checks

```sh
npm run check
```

This runs TypeScript checks, builds the production interface and runs the Node test suite. Tests use temporary workspaces. To run the optional browser workflow after building, use `node tests/browser.mjs` with an existing Playwright installation. Set `PLAYWRIGHT_PATH` to its absolute package directory if necessary. Set `CHROME_CHANNEL=chrome` to use installed Chrome. Set `TEST_DEV=1` to run the browser workflow against Vite.

- [Component illustration guide](docs/component-art.md) covers SVG conventions and visual review.
- [RP2040 Shim pin reference](docs/rp2040-shim.md) maps Feather labels to raw GPIO numbers.

## License

IOT Warehouse is available under the [MIT License](LICENSE). Linked third-party datasheets, manuals and product images remain subject to their respective owners’ terms.
