---
status: approved
---

# Design brief: Disassembly Assistant (default)

**What the learner wants.** When both hands are busy taking something apart, there is no spare attention for making marks. The glasses should remember where each part came from, where it was put down and in what order it came off. Use color to tell similar parts apart. Show the part's color every time it is picked up. The learner left the timing of other cues open.

**Review key.** A paragraph or list item marked (default) is a proposal for review. The working title is provisional.

**This round's demo limit.** Keep the public YouTube video **under two minutes** and include a screen recording of the Lens running in Lens Studio Preview. The [current rules](https://learn-specs.devpost.com/rules) and [organizer guidance](https://learn-specs.devpost.com/resources) take precedence over the older video length in the closing template.

## The one spatial moment

The wearer picks up the next screw to return and immediately sees its color. A matching outline shows which empty hole it came from, even after the wearer steps to one side (default).

## Why it belongs on glasses

- **Shares the view and draws in the workspace.** The wearer can look from a loose part to its original position without stopping to check a phone or mentally rotating a photo to match the workpiece.
- **Leaves both hands on the job.** Picking up, setting down and putting back a part are all the input required. There is no separate marking, pairing, color selection, save or mode switch.

## Product or overlay

- **Overlay.** The intended use is assistance with physical parts during disassembly and reassembly.
- **What real sensing would require.** The glasses would have to distinguish similar parts, detect each pickup and release, and keep track of the same part as it moves. This capability has not been tested on hardware.
- **Preview stand-in (default).** Use three identical-looking virtual screws in a virtual plate. A grab or release supplies the identity and position that real sensing would have to provide. Keep a legible **“Simulated parts · No camera recognition”** label on the bench. The Lens must calculate the order and the prompts from the user's actual moves. Leave the removal sequence and the drop locations up to the user.

## Where things live

- **Work area (default).** A 36 × 20 cm mat sits on a virtual bench, centered 80 cm ahead and 35 cm below the initial eye position. The plate occupies the left half and the free placement area the right. Both stay fixed in the room as the wearer moves. Keep the simulation label along the back edge.
- **Parts and homes (default).** Space the three holes at least 7 cm apart. Give each 2 cm screw head a 5 cm grab target. A 4 cm outline sits just above the held screw head, leaving its center visible. A matching outline surrounds its original hole. The part outline follows the part. The hole outline stays on the plate.
- **Identity (default).** Give each part a stable pair of cues for the session, using a cyan circle, an amber triangle or a violet square. The shape repeats the color distinction for people who find the colors hard to tell apart. Neither cue encodes the order of removal.

## Hands and input

- **Move a part (default).** Aim, grab, drag and release with the standard one-hand interaction. In Interactive Preview, hold the mouse button to grab, move the mouse and release to set down. A soft white highlight on aim makes the large targets easy to find. Hovering alone records nothing.
- **Remember the move (default).** On lifting a seated part, retain its original hole. On the first valid set-down in the free area, record the part once in removal order and save its resting position. Returning it directly to its hole before setting it down cancels that lift. Moving a loose part again updates only its current position. If a seated part is removed again, record the new removal and keep its identity.
- **Guide the return (default).** After any number of removals, the next part to return is the last one removed that is still loose. The wearer can remove another part or start putting parts back immediately. Only releasing the expected loose part at its own hole clears that entry. An incorrect attempt returns the virtual part to its last valid location and leaves the order unchanged. No mode switch or confirmation is required.

## When things show

- **Every pickup.** Show that part's own color immediately, including when it is moved again or picked up out of order.
- **During a hold (default).** Keep the part's own cue visible through release. When lifting a seated screw, show its origin and temporarily dim the previous guidance. When holding a loose part out of sequence, keep the expected pair visible and leave the wrong hole unlit.
- **Between moves (default).** After a removal, fade all but a thin outline on the next part to return and its original hole. Brighten that pair when all three parts are loose, when the expected loose part is held or when a correct return reveals the next pair. Moving a loose part on the mat keeps the same return order.
- **After a match (default).** Fade the completed pair and light the next one. After the last match, briefly show “All parts back” at the plate and clear the guidance. If the active target moves out of view, briefly point toward it with a small arrow at the visible edge of the work area.

## Done criteria

Each one can be checked in Lens Studio's preview. These are proposed acceptance tests (default). A, B and C refer to the starting holes for testing only.

1. Hover over C, then remove B followed by A. Put each wherever you choose in the free area. Hovering leaves no record. Each pickup reveals the part's color immediately and keeps it visible until release. There are zero extra actions to mark, pair, choose a color or save.
2. Move B to a new spot. Its original color must appear again on pickup. Remove C and set it down. Without a mode switch, C and its original hole light up. Step sideways and back. The cues stay on the same part and hole.
3. While C is due, pick up A and try C's hole. A shows its own color, C stays due and the wrong part does not seat. Try C in a different hole. The same prompt remains. Return C to its own hole to advance exactly once.
4. After C, have a first-time tester use the cues to return A, then B, without help. Only the next pair stays highlighted between moves. B's cue must point to its latest resting place and its original hole. Returning B clears the guidance with no duplicate step.
5. Restart Preview and remove A, C and B, using different drop locations. The return order must now be B, C and A, with no leftover marks or placements from the first run.
6. In a fresh run, remove B and A, leaving C seated. Move B on the mat. B shows its own color while held, but A remains next. Return A immediately. B lights at its latest location along with its original hole. Return B and confirm the guidance clears. No extra action is needed to start this partial return.

## Out of scope

- Live camera recognition of real screws, physical tracking accuracy and validation on SPECS hardware.
- Cross-session memory, shared sessions and a general repair guide (default). The preview covers one bench and one disassembly cycle per run.

## Risks and open questions

- **Feel unproven.** The preview cannot establish whether real hands obscure small parts, whether two identical screws can be tracked through an overlap, or how comfortable the cues remain over time. A successful simulated run would validate only the interaction logic.
- **For review (default).** Check that the faint return cue helps the wearer resume a partially disassembled task without looking like an instruction to stop removing parts.
- **For review (default).** Test whether the colors and shapes stay distinct against the bench and whether the guidance leaves enough of the work visible. No preview test of this design has run yet.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
