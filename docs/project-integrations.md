# Project integrations

IOT Warehouse runs locally. The starter catalog ships with the app. There is no live connection from Warehouse to firmware, deployed devices or the dashboard.

Solid arrows show current relationships, including one-time references. Dashed arrows show proposals. Labels describe what passes between projects.

```mermaid
flowchart TB
    planner["iot-planner"] -->|Hardware snapshot| warehouse["IOT Warehouse"]
    firmware["Vanlab IOT"] -->|Board examples| warehouse
    warehouse -.->|Proposed pin map for review| firmware
    inventory["Private device inventory"] -->|Device configuration| firmware
    inventory -->|MQTT access requirements| vanlab["Vanlab"]
    firmware -->|Firmware image| device["Feather RP2040 with PoE"]
    device <-->|MQTT commands and state| vanlab
    vanlab -->|Metrics and camera feeds| dashboard["FVS Dashboard"]
    vanlab -.->|Home Assistant lighting controls| dashboard
    classDef focus fill:#174838,stroke:#69cfa3,color:#fff,stroke-width:2px
    class warehouse focus
```

## Current

- **Planning.** The [starter data](../src/data/seed.ts) takes hardware definitions from iot-planner. Vanlab IOT board examples informed the templates. A new workspace receives its own copy. Changes to either source do not sync into saved builds.
- **Deployment.** Vanlab IOT builds firmware using separately maintained device configuration. Vanlab manages the network, MQTT broker and Home Assistant. The inventory supplies access requirements. Applying broker permissions is a separate operation.
- **Dashboard.** FVS Dashboard already reads metrics from Prometheus and camera feeds from Frigate on Vanlab.

## Proposed

- **Pin map export.** A builder could review a Warehouse build’s component revisions and assigned pins against the Vanlab IOT configuration before compiling firmware. The export format and import process are open questions.
- **Lighting controls.** FVS Dashboard could use Home Assistant to control installed lights. A [lighting assembly](../README.md#trace-an-led-strip-supply) describes the planned wiring. Saving one does not provision a device or create a dashboard control.
