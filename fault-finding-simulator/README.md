# Felsökningslabbet / Fault-finding lab

Single-file, offline SVG lesson app for Sjöskolan. Open [the lab](./index.html), or save the index.html file and open it directly without an internet connection. Swedish is the default; EN switches language.

1. Choose Monday or Wednesday, then choose FF-01 **Lanternan**, FF-02 **Länspumpen**, or FF-03 **Isolerat IT-system**. Each new circuit starts in **Frisk referens**; **Slumpa fel** opens an unknown case.
2. Select a test point on the diagram or select a measurement in **Mätpanelen**. The app shows the stable measurement ID and probe information without giving the result. Enter the group's prediction or choose **Vet ej**. Start **Svarstid 45 s** if helpful; it does not advance the lesson or reveal anything.
3. Use **Mät och logga**. Each explicit reading records the prediction, result and circuit state. Changing power or START blanks the meter; it does not log a new reading. Live Ω/MΩ and floating-node measurements are blocked rather than logged.
4. Use **Till diagnos**, choose the group’s A–D hypothesis (or normal for the healthy baseline), ask for evidence, then click **Visa facit**. Choose **Till mätning** to gather more evidence before reveal. A new round resets the evidence and shuffles diagnosis positions.

For a reproducible round, open [teacher controls](./index.html?teacher=1), select **Lärarval → Fast runda A/B/C/D**. The letter chooses the same fault each time, not the position of its diagnosis. **Presentationsläge** hides teacher controls and model-answer reference values; [open directly in presentation mode](./index.html?present=1). This is only a display mode; a static HTML file has no authentication. Share the lab, not a teacher answer key.

The three diagram models and their voltages, currents, resistances, measurement IDs and seed ordering are unchanged. Diagram symbols are simplified IEC-style, not certified vessel drawings. The models do not simulate motor transients, contact arcing, source impedance, IT capacitance or protection timing. These are classroom simulations, not instructions for real equipment.

**Utrustningsvy / Equipment view.** The three diagrams retain their 2D measurement controls. An optional adjacent equipment view embeds original Blender renders: FF-01's lamp follows simulated voltage, FF-02 distinguishes contactor operation from pump motion, and FF-03 shows both indicator levels and Q1 position. The illustration uses model state and does not add connections, readings, or diagnoses. All art is inline and works offline; reduced-motion users get stable indicators and the same status text.
