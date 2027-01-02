# Biltong Timer user guide

Download **[Biltong-Timer.exe](https://github.com/SAR-2019/Biltong-Timer/releases/download/v1.11/Biltong-Timer.exe)** and [verify the file in PowerShell](../README.md#verify-the-download-in-powershell). Double-click the EXE to run it offline on Windows 10 or 11 x64 with Microsoft Edge WebView2 Runtime.

Hover over controls and readouts for quick help, or move through the controls using **Tab**. On a touchscreen, press and hold. Press **Escape** or tap elsewhere to dismiss help. Hover over a hook to see the starting and target weights with and without a hook.

## Windows notifications

The Windows app sends a notification when a hanging piece meets both its weight and active drying time targets. Keep the app running. It can be minimised, on another tab or displaying another batch. Alerts are on by default. Open **Options → Cabinet → Windows notifications** to switch them off or **Send test** to check the banner. Click the notification or the tray icon to return to the app.

Hooks that turn green together share a notification. Green hooks stay quiet when you open the app, restore a backup or enable alerts. If a piece falls outside its targets and later meets both again, it can trigger a new alert. The red weigh-in clock is independent. Closing the app stops notifications. The HTML edition has no Windows alerts.

## Weights, time and evidence

**Before marinating**, enter the total raw beef weight without hooks or the tub in Recipe. **After marinating**, drain the strips consistently and use each strip's drained weight for its dryer starting weight. Choose **With hook** if the hook is on the scale. The app subtracts that tare, calculates the texture target from the meat and adds back the current hook weight for the scale display.

**Options → Defaults** sets the earliest review for new batches. The initial 48 active hours is a planning choice. Use **Drying target → Earliest review** for a batch override. Older open batches begin with the 48-hour checkpoint and keep their recorded weights and timestamps. Older finished records retain their original status.

**Recipe → Process minimum** records the active hours and supporting reference from a validated method. Save and select that recipe to reuse its settings. Verify the formulation, thickness, equipment and drying conditions match the evidence. Changes to ingredient ratios or the marinade reminder require a review of saved evidence. The app cannot verify those conditions. [Karolenko et al., section 3.2](https://www.mdpi.com/2076-2607/8/5/791) reported a five-log reduction of Salmonella after six days for a specific controlled overnight method. Neither 48 nor 144 hours establishes safety for a different process.

Use **Pause / log** for current or past interruptions. Each hook counts from its own hang time or a later batch start. Older pieces missing hang times use the batch start. Time off a hook and time in a closed batch are excluded. Overlapping breaks count once. A break can invalidate a process even if the active hours are later made up.

If you entered weights after hanging the pieces, open the pencil beside the batch name. Set **Drying started** in local time, tick **Apply hang time to all loaded hooks** and save. This includes removed pieces and leaves the weigh-in history intact. For one piece, select its hook and use the pencil beside **Start**. A hang time cannot be in the future or after the first weigh-in.

An orange tick marks a piece that reached its weight target before the time checkpoint. The tick turns green when the checkpoint and any longer recipe minimum have passed. A small orange **!** on the green tick and an **Under 72 h** label show that the piece is still in the warning period. Select it to see the remaining active time. The warning clears automatically at 72 active hours. The red weigh-in clock is independent. None of these indicators verifies food safety.

**Finish batch** is red and locked before 48 active hours, orange with a warning from 48 to under 72 hours, then green with normal confirmation. A longer review or recipe minimum keeps Finish locked. The shortest active time among pieces still hanging determines the colour. Once the dryer is empty, the last regular removal sets the colour. Time freezes at removal. **Remove early** records a withdrawn strip separately. If drying must stop early, record the batch as **Stopped early**. PDF and CSV exports show the time checks, interruptions and shelf evidence separately.

**Shelf stability** on each hook uses the latest recorded water activity if available, with a strict threshold below 0.85. For a lab comparison, also record the same strip's raw, unhooked weight before marinating. Retain its identity and enter the weight and thickness under **Shelf stability**. Use the laboratory threshold for comparable slices and the exact process. Renew the evidence annually and for process changes. A missing measurement or correlation leaves this check unverified. Refrigeration and low water activity cannot establish pathogen reduction. [New Zealand MPI, Making biltong](https://www.mpi.govt.nz/dmsdocument/70155/direct#page=1)

## Optional Cure #1

Start with the box unticked. **Options → Defaults** lets you record the exact commercial premix, its sodium nitrite and salt percentages, and an optional percentage of raw beef from a validated process. Check the manufacturer's directions specifically cover your use. Never substitute pure nitrite or Cure #2. A product name alone cannot establish a dose. [Example of product-specific directions](https://www.smokedandcured.com.au/product/cure-1-6-25-1kg-bacon-ham-etc/)

In **Recipe**, tick **Include Cure #1** to confirm those details or override them for the current batch. The field accepts a premix rate in percent below 1. Entering grams per kg here would give a tenfold error. The displayed conversion helps check units. This input range does not establish a safe dose. The app calculates the premix mass from raw beef, multiplies by its actual salt fraction and deducts that salt from the target. It shows nitrite added per kg of raw beef, which cannot establish the residual nitrite after processing. Untick to use plain salt alone. Avoid duplicating the premix under Extra ingredients.

## Dryer options

Weigh one empty hook, then open **Options → Cabinet → Hook weight**. The initial value is 11 g. Enter 0.1–999.9 g with up to one decimal place. Changes apply to the open batch and become the default for new batches. If the selected batch is finished, changes apply to new batches only.

The map and list show what the scale would read with the currently selected hook. **Weigh-ins** shows the original scale reading and the hook weight deducted at that time (tare). Each saved measurement keeps its own tare, including in PDF and CSV exports. Older readings taken with a hook retain the original 11 g tare. To correct a single entry, use its pencil and change **Hook weight for this reading**.

Open **Options** in the top bar (the sliders on narrow screens). **Cabinet** has separate switches for temperature, humidity and water activity. Under **Hook layout**, choose 1–26 columns, 1–50 rows and a total hook count up to the grid capacity. Columns are the vertical rails A through Z. Rows count from the back of the dryer towards you. The initial layout is three rails with five positions each.

Changing the dimensions starts with a full grid. A lower total spreads hooks across the rails. Click the preview to add or remove individual positions. These changes describe the dryer itself. For a partial load, you can simply leave positions empty.

Choose whether to apply a layout to this batch, new batches, or both. Other saved batches keep their own layouts. You cannot hide a recorded hook or a draft reading. If a smaller layout would exclude one, apply it to new batches only. Reopen finished batches to edit them.

## Your first nine pieces

1. **Choose a tested method.** Read the Guide tab first. This is a weight tracker and seasoning calculator. A home dryer and the settings here cannot verify food safety.
2. **Weigh the raw silverside.** Tare the empty tub, add the unseasoned strips and enter the total under Recipe. Choose g or kg. Salt is a percentage of raw meat. The vinegar control starts at 250 mL/kg and includes a 150 mL/kg preset. The optional seasonings use 10 g of crushed coriander seed and 3 g of cracked pepper per kg as flavour suggestions.
3. **Set the fridge reminder** if useful. The starting time can be backdated. The timer tracks elapsed time while closed and shows its reminder inside the app. It stops when you record the first hook.
4. **Choose the target.** In Dryer, the default is 60% of starting meat weight remaining. Choose Weight loss if you mean 60% lost. The percentage applies to all strips in the batch.
5. **Choose the positions.** Select A1 and set Entry order to **3 per rail**. Enter the drained strip's exact scale reading, then press Enter or Save & next. The shortcut follows A1, A3, A5, B1, B3, B5, C1, C3 and C5. The front of the dryer is at the bottom. Click any position for a different layout. Only occupied hooks count.
6. **Choose what is on the scale.** Use Meat only for a bare strip or if you zeroed the scale with the hook already on it. If the scale includes the hook, choose the button showing its weight. You can switch before any weigh-in. Batch totals always exclude hooks.
7. **Check each piece.** Hover to see both targets or choose List → Loaded only. Select a piece, match the scale setting and log the reading. An orange tick means weight reached with time pending. An orange **!** on a green tick means under 72 active hours. Safety remains unverified. Choose the pencil next to Start or Latest to correct that entry. Open Weigh-ins to edit an older measurement. Enter the scale reading and check whether it included a hook. The app keeps the measurement time and recalculates the results.
8. **Remove a piece.** Choose the hook and select **Finish hook**. Enter the final scale reading or select **Use latest weight**. Verify the hook weight and removal date and time, then confirm. The app keeps every weigh-in and the batch timer keeps running.
9. **Finish or revisit.** Choose **Finish batch** beside the pencil, then confirm to stop the timer and lock the weights. The status changes from **Drying** to **Finished**. The time checks must be met even if weight targets have been reached. **Reopen batch** counts the period since finishing as an interruption. Open Batches to revisit a previous batch.

### Individual hook history

Open **Weigh-ins** to see the starting weight followed by the readings from oldest to newest. Select **Oldest first ↑** to reverse the order. The **Meat weight** arrow orders the measurements by weight after subtracting each hook. Sorting only affects the display. **Undo last weigh-in** always targets the last reading you saved.

Use **Loss since** to compare each reading with the **Start** or **Previous weigh-in**. The app calculates grams and percentage from the selected reference weight. For example, a strip that went from 77 g to 48 g to 35 g has lost 42 g (54.5%) since loading and 13 g (27.1%) since the previous weigh-in. Previous always means the preceding measurement in time, even with the list reversed. Increases are labelled as gains. The live preview uses the same choice. Neither option changes the drying target.

### Drying graphs

Select a loaded or removed hook and choose **Graph** beside **Weigh-ins**. **Weight** plots the meat weight after subtracting the hook. **Loss %** uses the percentage lost since hanging. The dashed line marks your target. Hover, tap or use the arrow keys on the chart to read a measurement.

Choose **Rate** to see the grams lost per hour in each interval. A step down means drying slowed. For example, losing 20 g in 10 hours followed by 10 g in 10 hours takes the rate from 2 g/h to 1 g/h. A negative rate indicates a gain. Intervals with no time between readings have no rate.

Choose **Batch graph** beside the timer to compare pieces of different sizes. Hover over a hook label to highlight its curve or select it to hide or show that hook. **Clear** hides the lines so you can pick a few. **In dryer** excludes removed pieces. **Fastest + slowest** keeps the extremes of the current selection, including ties. **All** restores the whole batch. Choose a hook in the table for its individual graph and **Batch graph** to return to your selection.

The ranking uses the percentage of starting meat weight lost per 24 hours from hanging to each hook’s last reading. For example, a piece down 15% in 12 hours averages 30% per 24 hours. This describes past readings. Drying can slow as the piece gets lighter. Hooks with only a starting weight or no time between readings stay unranked.

**Active time** excludes logged pauses and time off the hook. **Elapsed** includes them. Changing the clock adjusts both the graph and rates. Older records without a hook loading time use the batch start. Graph controls leave your weights, targets and history unchanged.

### Which pieces still need weighing?

A clock on the map or list marks a hanging piece whose last weight is **more than six hours behind the newest reading in the batch**. Choose **Next** beside the count to jump between marked hooks. Hover over a hook to see its measurement time, or select it to see how far behind it is. The drying colour and target tick stay visible.

If you weigh all nine pieces on the 5th and weigh one again 24 hours later, the other eight show clocks. Once the readings are within six hours of one another, the clocks disappear. Leaving the app overnight does not change them. The comparison includes starting and final weights. Empty positions, removed hooks and completed batches never show clocks. An older backup with no time on a piece shows a reminder for it once there is a timed weight to compare against.

A blue marker reserves each removed position for the rest of the batch. Select it to see the final meat weight, loss and removal time. **Weigh-ins** shows the original scale readings. **List → In dryer only** filters out removed pieces and empty positions. The count in the header shows what is still hanging. The starting and target weights include all the pieces in the batch.

The pencil beside **Final** corrects the weight or removal time. The time must be at or after loading and the previous weigh-in, and cannot be in the future. **Reopen hook** lets you resume logging a piece without losing its previous removal. The report includes removals, reopenings and corrections. **Clear hook** is for discarding an incorrectly loaded entry.

### Saved recipes

Under **Recipe**, adjust the base amounts for crushed coriander seed and black pepper. Choose **Add ingredient** to enter another seasoning in grams per kg or a liquid in millilitres per kg of raw beef. For example, 2.5 g/kg of paprika gives 5 g for 2 kg of beef. The ingredient pencil lets you edit or remove each addition. The salt target includes the salt supplied by the optional Cure #1 blend. Salt in additional ingredients such as sauces is excluded.

**Save recipe** keeps a named copy of the ratios, extra ingredients and reminder duration. Saving under the same name asks before replacing that copy. **Saved recipes** lets you preview a mix, use it, delete it or return to the original base. Applying a recipe keeps the current raw weight and any existing timer. Changing or deleting a saved recipe leaves other batches intact. Each batch report includes the quantities used in that batch’s calculation.

### Example with an 11 g hook

| Scale setting | Initial reading | 60% remaining | 60% loss |
|---|---:|---:|---:|
| Meat only | 200 g | 120 g | 80 g |
| With 11 g hook | 211 g | 131 g | 91 g |

The calculator subtracts 11 g when present, applies the percentage to the meat, rounds the target to 0.1 g and adds 11 g back for a hooked reading. A batch target is the sum of the individual meat targets. The drained starting weights may differ from the pre-marinade total.

## Food safety and assumptions

Traditional biltong uses several controls together. Use a validated process matching your strip thickness, formulation and equipment. If you don't have one, avoid uncooked home drying. A weight, elapsed time, vinegar amount or water activity measurement alone cannot show that harmful bacteria have been destroyed. Do not assume the product is shelf stable. [Australian Meat Industry Council, section 8.6 on dried meats](https://amic.org.au/wp-content/uploads/2025/08/Guidelines-for-the-Safe-Manufacturing-of-Smallgoods-Third-Edition-v080825.pdf#page=150) · [Jones et al., weight loss and vinegar study](https://doi.org/10.1016/j.meatsci.2019.06.003)

The calculator starts at 2.2% total added salt with a 2–5% input range. These are recipe choices. **There is no universal 2% safe minimum.** The quantities use raw meat weight as the denominator and do not predict salt uptake. The vinegar rates are recipe preferences with a 5% acidity assumption. Changing the volume changes the concentration in the tub.

The adjustable **18-hour** fridge reminder is a planning estimate for flavour. A controlled biltong study included a 16–20 hour pan marinade with a different formula and controlled drying. That result does not establish a time adjustment for 150 versus 250 mL/kg of vinegar. [Karolenko et al., sections 2.4 and 3](https://pmc.ncbi.nlm.nih.gov/articles/PMC7285303/)

Keep the covered tub at 4 °C or colder, use clean equipment, keep raw beef separate from ready-to-eat food and discard used marinade. The home jerky method linked below uses much thinner strips than 1.5–2 cm biltong. Follow that method in full if choosing jerky. [FSANZ storage guidance](https://www.foodstandards.gov.au/business/food-safety/storing-food-safely) · [USDA guidance on heat before drying](https://ask.fsis.usda.gov/article/Why-is-temperature-important-when-making-jerky) · [National Center for Home Food Preservation, jerky](https://nchfp.uga.edu/how/dry/meat-and-poultry/jerky/)

## Cabinet settings and water activity

Open **Options → Cabinet** or select the cabinet setting on the dryer map. Temperature starts at **25 °C** for new batches. Humidity and water activity start off. The temperature and relative humidity settings describe the cabinet controls. Actual conditions can differ. Leave either setting blank if unknown. Both accept one decimal place.

Each switch applies across the app. Turning off temperature or humidity hides that setting from the dryer and batch exports until you switch it on again. Changes to a value apply to the open batch and become the default for new batches. When viewing a finished batch, changes apply to new batches only. Previously loaded batches from older versions start with blank setpoints. Their original per-hook measurements remain in history, backups and exports, including when you correct a weight.

Enable **Water activity meter** to add an optional field to the starting weight and weigh-in forms. Enter the individual piece’s meter reading from 0 to 1 with up to four decimal places. Disabling the field retains past values in history, backups and exports. The app does not infer water activity from weight or room humidity.

Use the pencil in **Weigh-ins** to enter a missed reading or correct an earlier entry. Saved changes keep the original measurement time. The PDF and CSV record the before and after values.

## Exporting an individual batch

Select the batch under **Batches**, then choose **Export batch**. The optional preparer name, lot or supplier and notes are saved with that batch when you export. The Windows edition saves a PDF directly. In the browser, choose Save as PDF in the print dialogue. Both editions export CSV.

Both formats include meat loss in grams and percent since the start and since the previous measurement for every weigh-in and removal. The first weigh-in uses the starting weight for both comparisons. The starting row has no loss values. A negative loss is a gain. The four CSV values are numeric, with percentages expressed in percentage points (54.5 means 54.5%). Correcting a weight recalculates the comparisons, regardless of the current history order or **Loss since** selection.

The report includes the current recipe settings and calculated quantities, timers, physical layout, targets, individual measurements, hook tare and corrections. Each enabled cabinet setpoint with a value appears once under the dryer settings. Only older per-hook measurements add temperature or humidity columns. Water activity columns appear when enabled or when the batch contains meter readings, including prior readings in the correction history. PDF times use the computer's time zone at export. CSV timestamps use UTC. CSV has one header row and a Section column for filtering batch details, settings, readings and corrections.

This is a general record of manual entries. It does not certify compliance, verify the actual ingredients or measure dryer conditions. The record is editable. Changes to settings are reflected at export without a revision history. Starting and check weights corrected, undone or cleared since version 1.1 include the previous recorded values and change times. Older batches retain their original map and logs. The original app did not record per-piece loading times or edits, so those cannot be reconstructed.

## Local data

The Windows app remembers your monitor, window position, normal size and maximised state in `%LOCALAPPDATA%\Biltong Timer\window.json` when you close it. If you close it while minimised, it restores the last visible state. If the monitor is unavailable, the app opens on your primary display. This preference stays on this PC and is separate from batch backups.

Windows saves batches and recipes to `%LOCALAPPDATA%\Biltong Timer\batches.json` with the previous save in `batches.json.bak`. Use **Batches → Backups → Open data folder** to locate the files. The previous save is replaced with each update. Browser storage is tied to the browser and file location. Use **Batches → Backups → Export all batches and recipes** to keep a separate JSON copy, especially before moving the HTML file or clearing browser data. Restoring a backup replaces both collections after confirmation. Older backups contain no saved recipe library. There is no automatic sync.
