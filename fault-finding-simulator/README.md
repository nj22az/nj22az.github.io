# Felsökningssimulator / Fault Finding Simulator

Tre interaktiva, svartvita övningsscheman för Sjöskolans distansundervisning:

- **FF-01 Lanternan:** Ohms lag och spänningsfall under last. TP3 delar plussträckan i X1 och W1.
- **FF-02 Länspumpen:** manöver och kraft som separata grenar, med gemensam 24 V DC-matning. START har ingen självhållning i modellen.
- **FF-03 IT-systemet:** 230 V mellan polerna. Idealiserade, resistiva indikatorgrenar, första fel och ett tillstånd efter frånkoppling. Ingen modell av kapacitiva läckvägar eller transienter.

[Läs online](https://nj22az.github.io/fault-finding-simulator/) eller öppna `index.html` i webbläsaren. Sidan är fristående och kan användas offline. Svenska är standard; EN byter gränssnittsspråk. Rita inte in verkliga anläggningsdata i den här modellen.

## Lektion

1. Börja i friskt läge. Förutsäg innan ni klickar: röd prob, svart prob och förväntat värde.
2. Slumpa ett fel. Dela kretsen med en mätning som skiljer två hypoteser.
3. Läs sedan uppmätt värde, jämför med förväntat och skriv slutsatsen.
4. Rösta A–D och visa lösningen efter att alla fått tänka. Svarens ordning blandas per runda.

**För undervisaren:** `?teacher=1` visar en kontroll för att välja fasta övningsfall. Dölj valet när skärmen delas. Bokstaven som väljer ett fall är inte nödvändigtvis bokstaven för rätt svar. Detta är presentationsstöd, inte åtkomstskydd; webbappen innehåller modellen och kan avslöja sitt eget facit. Den separata lärarmanualen med fullständigt facit ska inte delas med eleverna.

## Begränsningar och säkerhet

En pedagogisk simulator, inte ett godkänt elschema eller instruktion för arbete på en verklig anläggning. Skrov och DC-minus är inte utbytbara begrepp. Verkliga IT-system kan ha andra polspänningar mot skrov än den balanserade undervisningsmodellen. Indikatorer bevisar aldrig spänningslöshet. Resistans- och isolationsprov visas enbart som idealiserade prov på spänningslösa, avskilda objekt. I verkligheten gäller anläggningens arbets- och säkerhetsrutiner.

## Kontroll efter ändringar

- Öppna alla tre scheman på bred och smal skärm; kontrollera att etiketter, mätlistor och visningar fungerar på svenska och engelska.
- Navigera med Tab och Enter/Blanksteg. Kontrollera att diagrammets fokus inte tappas efter en mätning.
- I FF-01 ska riktade spänningsfall summera till matningen, med avrundningsmarginal.
- I FF-02 ska START i viloläge bryta styrningen. Matning fram till kraftgrenens öppna kontakt är inte samma sak som att motorn går.
- I FF-03 ska varje hel indikator följa sin egen spänning. Kontrollera att frånkopplat läge inte tillskrivs driftvärden.
