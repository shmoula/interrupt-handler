# Interrupt Handler

A top-down stealth puzzle. The player dials into numbered lines to freeze the devices on them, and walks a technician past while the call lasts.

## The room

**Room**:
One hand-made puzzle: a **Route** and one to five **Lines**.
_Avoid_: Level, stage

**Route**:
The one fixed path through a **Room**, from its bottom to its **Exit**. Everything that isn't route is wall.
_Avoid_: Track, maze

**Corridor**:
A stretch of eight **Tiles** that the **Route** crosses sideways.
_Avoid_: Hall, lane

**Passage**:
The two **Tiles** that join one **Corridor** to the next. The first of them is a **Safe spot**.
_Avoid_: Stairs, link

**Tile**:
The unit of length and place in a **Room**.
_Avoid_: Cell, square

**Position**:
How far along the **Route** something is, counted in **Tiles** from 0.
_Avoid_: Coordinate (that is a column and row on the map)

**Safe spot**:
A **Tile** where the **Technician** stops and is never **Watched**.
_Avoid_: Checkpoint (nothing is saved there), shelter

**Exit**:
The last **Tile** of the **Route**. Reaching it clears the **Room**.
_Avoid_: Goal, door (that is a **Device**)

**Technician**:
The figure the player sends along the **Route**.
_Avoid_: Player (the person), hero, hacker

## Lines and devices

**Line**:
A numbered connection, from LINE 3 upwards, that holds one **Device** or is empty.
_Avoid_: IRQ, port, channel

**Neighbour lines**:
The **Lines** directly above and below a **Line** in the list.
_Avoid_: Adjacent devices (nearness on the map doesn't count)

**Device**:
A **Camera**, a **Turret** or a **Door**, each with a clock of its own.
_Avoid_: Enemy, obstacle

**Camera**:
A **Device** that always watches the same **Tiles**, except while **Frozen**.

**Turret**:
A **Device** that watches two areas in turn, and keeps watching one of them while **Frozen**.
_Avoid_: Gun (it never shoots)

**Door**:
A **Device** that opens and shuts, and makes the **Technician** wait while shut.
_Avoid_: Gate

**Watched**:
Said of a **Tile** where the **Technician** would be **Seen** right now.
_Avoid_: Dangerous, lit

**Frozen**:
Said of a **Device** whose clock stands still because of a **Call**.
_Avoid_: Disabled, paused (that is the whole game)

## The call

**Modem**:
What the player plugs into exactly one **Line** at a time.
_Avoid_: Phone, plug (that is its picture)

**Call**:
The time from dialing to hanging up. It goes through four **Stages**.
_Avoid_: Connection, hack

**Stage**:
One part of a **Call**: DIAL, CARRIER, NEGOTIATE or CONNECT. Each later one freezes more **Lines**.
_Avoid_: Phase, level

**Stack**:
The memory all **Calls** in a **Room** have used since it last started. It is the score, and lower is better.
_Avoid_: Score, noise, heat

## Results

**Seen**:
The failure when the **Technician** is on a **Watched** tile.
_Avoid_: Caught, shot

**Stack overflow**:
The failure when the **Stack** reaches its limit.

**Crash**:
What the player sees after being **Seen** or after a **Stack overflow**, before the **Room** starts again.
_Avoid_: Game over, death

**Fail**:
One try that ended in a **Crash** or a late restart. Fails unlock the **Hint** and **Skip**.
_Avoid_: Life, death

**Hint**:
The clearer text a stuck player can ask for in a **Room**.

**Skip**:
Opening the next **Room** without clearing this one.

**Medal**:
Gold, silver or bronze, given for the **Stack** of one cleared **Room**.
_Avoid_: Star, rank

**Best**:
The lowest **Stack** with which a **Room** was ever cleared.
_Avoid_: High score, record
