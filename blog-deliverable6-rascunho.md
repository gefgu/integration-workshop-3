# Deliverable 6 — Project integration (additions from the presentation slides)

> Draft for the Notion blog post "Deliverable 6" (Education Plus workspace). Built from
> "TedTronics Deliverable 6.pdf" (23 slides). Check the hours before publishing.

## Hours

| Estimated | Worked | Delayed |
|---|---|---|
| 32 h | 43 h | 8 h |

The presentation followed five parts: (1) introduction, (2) mechanical — the physical part of the project,
(3) electronic — routing, (4) software I — computer vision and simulation, (5) software II — website, app and
bench layout.

## 1. Mechanical

**The connectors.** The bench's upper part has two banks of 11 columns. Each column holds a 3D-printed connector
that sits on a copper strip glued to the bench, so every socket of a column is the same electrical node.

**Component basics.** Each kit component (e.g. the LED) is a printed block whose two legs fit into neighbouring
connectors. Holes in the bottom of each leg hold the conductive metal contact that touches the copper strip.

**Communication with the student.** The bench has a joystick (move and click), a separate button, and a 7"
screen in a printed housing with ventilation slots.

## 2. Electronics

**Two ESP32.** One reads the bench inputs (joystick, buttons) and the smart components; the other handles the
routing between columns.

**Electronic routing.** Each copper track (A, B, C, D, …) goes to an MT8816AE1 analog crosspoint switch. The
switch can join any two tracks — for example A → D — so the bench itself can connect columns.

**The core: Raspberry Pi.** It controls the camera, talks to the teacher's phone app (Bluetooth) and to the two
ESP32, and runs the bench interface on the screen.

## 3. Software I — computer vision and simulation

The camera reads the real board and the bench screen draws the same circuit: in the integration test, a 5 V
battery, a 1 kΩ resistor and an LED placed on the physical bench appear on the simulated board, which then
computes the current and lights the LED.

## 4. Software II — website, app and bench

The three parts share one database (Neon), so whatever the teacher creates on the website reaches the app and
the bench.

- **Website (teacher area):** lessons, modules, classes, students, dashboard and an editor with the component tray
  (5 V battery, LED, buzzer, 220 Ω / 470 Ω / 1 kΩ resistors, 1000 µF capacitor, button, potentiometer), the
  breadboard and its schematic, and the lesson's steps and questions.
- **Mobile app:** the teacher connects to the bench over Bluetooth, picks the class, the student and the module,
  and sends the lessons; the app also uploads the students' progress.
- **Bench:** the student sees a greeting, the next lesson and the module's lessons (guided lessons and
  challenges, done / new / locked), plus ranking, camera view and sign-out.

Demo videos of the website, the app and the bench were shown during the presentation.
