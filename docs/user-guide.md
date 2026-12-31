# User guide

[← Project overview](../README.md) · [Open the planner](https://main.d376y35e5ak2vx.amplifyapp.com/)

## 1. What problem does it solve?

Before the Rush helps a coordinator rehearse a shift: choose available volunteers, distribute them between registration and parcel collection, and investigate queues before opening. It provides decision support using synthetic simulations, not an attendance system or a live food-bank database.

## 2. Plan a shift

| Section | What to do |
| --- | --- |
| **Shift planner** | Set shift name/date, opening time, length, expected families, arrival pattern and available desks. |
| **Volunteers** | Add volunteers manually or import a CSV. Mark their training and availability. |
| **Staffing options** | Wait for the calculation, compare the splits and choose one. If no trained split passes both checks, review cover and layout. |
| **Briefing** | Review registration, collection, reserve and absent groups, wait metrics and assumptions. Use **Print / Save PDF**. |
| **Simulation lab** | Follow the link from the selected staffing option for a deeper examination. |

A registration specialist can work at registration; a collection specialist can work at collection; a volunteer trained for both can cover either. A single volunteer cannot be assigned to both stations simultaneously. Extra available people may be kept in reserve. The planner assumes full-shift cover.

### Import a volunteer rota (CSV)

Download the example inside the app or save the following as `rota.csv`:

```csv
id,skill,available
V01,registration,yes
V02,collection,yes
V03,both,yes
V04,both,yes
V05,collection,yes
V06,collection,yes
V07,registration,no
V08,both,no
```

- Use the exact header and 1–50 unique anonymous IDs (letters, numbers, underscores and hyphens).
- Valid training values: `registration`, `collection`, `both`. Availability: `yes` or `no`.
- Keep the CSV smaller than 8 KB. Import replaces the current rota after confirmation.
- Do not use actual names, addresses, client records or other identifying data.

## 3. Read your briefing

Three headline quantities matter:

| Metric | Meaning |
| --- | --- |
| Under 15 minutes | Average proportion of families per simulated shift with combined queue wait strictly under 15 minutes. |
| Average wait | Estimated average total queue time across registration and collection, excluding service. |
| Over 15 minutes late | Proportion of simulated shifts finishing more than 15 minutes after scheduled closing. |

The coordinator targets at least 90% of families waiting under 15 minutes (using the model's simultaneous lower confidence bound) and at most 10% of simulated shifts finishing more than 15 minutes late. The late threshold is an example planning setting, not a service standard. The lab lets you change it. A plan may have a high waiting score and still finish too late; uncertainty or a failing check should lead to review. These metrics are not promises.

## 4. Explore the simulation lab

Use the **Guided tour** the first time, or choose **Sections** on mobile.

| Lab section | Why it exists |
| --- | --- |
| **Settings** | Adjust family count, service times, arrival pattern, desk limits, staffing and earlier intake cutoff. |
| **Results** | See the waiting and late-finish metrics for the selected plan. |
| **Replay** | Watch one synthetic day, play/pause, restart, change speed or jump to a chart point. Practice scenarios allow moving one volunteer between stations. |
| **Staffing** | Inspect other splits and station waiting times. Apply a suggested plan only when its constraints make sense. |
| **Compare** | Pin a result, change one assumption, and see the difference. Percentage changes are shown in percentage points. |
| **Saved shifts** | Save a scenario on this device, then load it for later comparison. |
| **How it works** | Review assumptions and statistical limitations. |

### A simple experiment

1. Choose a sample shift or enter your own synthetic counts.
2. Pin the current result in **Compare**.
3. Apply a stress test such as **Two absent** or **Demand +30%**.
4. Select a different staffing split with the same available team, when feasible.
5. Compare waiting and late-finish metrics. Use **Undo last change** in the stress-test area to undo the most recent stress-test change.
6. Inspect **Replay** to see one example queue. The chart samples 24 moments and can miss peaks; the headline numbers use all trials.

### Custom arrivals (separate from the roster CSV)

In the lab select **Custom or CSV** and use one row of 2–24 non-negative whole counts, with at least one nonzero count. Example:

```csv
30,50,25,15
```

Each count represents an equal part of the intake window. The import sets the family total to the sum (120 in this example); each family samples the resulting time distribution independently. Counts are aggregate, not identifiable records.

### Share and save

- Saved scenarios/rota entries are stored in the browser, not synced to other devices. A pinned result clears on reload.
- **Share settings** produces a URL fragment for the lab's numeric settings. Anyone with the link can inspect them.
- **Export JSON** and **Print / Save PDF** produce files you control. Review them before sharing.
- The hosted planning assistant uses local rules and templates. It does not call a live model; review any suggested settings before applying.

## 5. Before using a plan in the real world

Confirm staffing, training, station layout, actual service times and demand with the coordinator. The model assumes pre-packed parcels, no initial queue, fixed full-shift staffing and no interruption. It does not estimate the impact of denied entry if intake closes earlier. Do not implement admission changes solely based on this simulation.

[Read the model and limitations →](architecture.md)
