# Disassembly Assistant

Three screws look alike. You move the first one to make room for the third. A photo is already out of date. This SPECS Lens uses marks on the parts and their original holes to help you put everything back.

**Simulation boundary**  
All three screws are virtual. The grabs and releases in Lens Studio Preview supply part identity and position. No camera identifies physical screws. Memory lasts for one Preview session.

## Try it

Open `Lens.esproj` in Lens Studio 5.25.1. Allow the project to import, then use **SPECS 27** in **Interactive Preview**. Look down about 24 degrees at the mat. The plate is on your left and the open space is on your right. If the bench isn't visible, use the look control in the Preview panel to tilt the view down. Restart Preview to reset the bench.

1. Aim at the screw head and wait for its white hover outline. Hold the mouse button and drag it to an open spot on the right. Release. Try the same thing with a second screw. Leave room between them.
2. Move the first one again. It should still have its own color and shape on pickup. The second screw is still next to go back.
3. Return the highlighted screw to its matching hole. Find the first one at its **new** spot. Put it back. The third screw never needed to move.

For the full challenge, start again and remove all three. Try the wrong screw or hole. The screw should return to its last valid position and the current pair should stay lit. Work backward through the pairs until the bench says **All parts back**.

## What the marks mean

| Starting hole | Shape | Color |
| --- | --- | --- |
| Far left | Circle | Cyan |
| Right side of the plate | Triangle | Amber |
| Near left | Square | Violet |

The marks identify parts. You choose the order. A grab exposes the part's identity. Only a valid drop after removal adds it to the return sequence. An extra move updates the resting spot without changing that sequence. There's no button to mark, save or switch modes.

## Design and implementation

The [design brief](devpost/design-brief.md) came from the Devpost Learn `plan-lens` interview. The participant chose the repair problem, automatic memory and color on every pickup, then reviewed the brief. An AI coding agent used CLAD and Lens Studio MCP with the SPECS Base Template to build and test the Lens.

- [BenchState](Assets/Scripts/BenchState.ts) handles pickup, release, cancellation and reverse order.
- [BenchProjection](Assets/Scripts/BenchProjection.ts) accounts for the height difference between a lifted outline and a socket. The two should line up from the viewer's position.
- [BenchMain](Assets/Scripts/BenchMain.ts) connects the workbench to Interaction Kit. [BenchGeometry](Assets/Scripts/BenchGeometry.ts) generates the plate, screws and marks. [BenchUI](Assets/Scripts/BenchUI.ts) creates the labels.
- [LEAF scenarios](Assets/Scripts/Tests/BenchSequence.ts) exercise the workbench in Preview. [LeafIndex](Assets/Scripts/Tests/LeafIndex.ts) registers the cases. The scripted demo uses simulated input.

## Reproduce the checks

Run the scenarios individually in the LEAF panel in Preview, with device execution off. Start each from a fresh Preview. The six main cases cover two initial removals, relocation and a change of view, two incorrect returns, a full return, a new order and a partial return. Two extra cases cover cancellation and overlapping drops, and the temporary direction hint.

- For `bench_02_relocate_B_lift_C`, set `walk` to `yes`. At the movement prompt step right about 10 cm, then return to the starting view at the next prompt.
- For `bench_08_edge_arrow`, turn the view to the right at the prompt so the target leaves the frame. Hold until the edge arrow fades.
- For a paced walkthrough use `bench_demo`. Its scripted actions are separate from a first-time user test.

## What was verified

In the saved SPECS 27 development project, all six acceptance scenarios, two additional cases and the default demo passed in LEAF. A separate input check dragged the rightmost screw out and back with the mouse from the center and after a 10 cm step to the right. One quick attempt missed the target and succeeded on re-aiming.

The demo video uses timestamped Preview panel captures of a scripted run with a camera move. It was captured before development-only inspection tools were removed. The low capture rate makes movement look stepped. Camera-dependent tests have a 30-second window for each external camera action. The optional walking demo timed out on retries when that window was missed. The dedicated sideways check passed.

## Scope and credits

This project was created for [Learn AR with SPECS](https://learn-specs.devpost.com/). The SPECS Base Template, its lighting environment, Interaction Kit, UI Kit and supporting packages come from the Lens Studio toolchain. The project packages include Interaction Kit, UI Kit, Motion and Icons 4.0.0, Leaf 4.0.1 and a Bitmoji 3D 10.0.1 component supplied as a dependency. No avatar appears in this experience. The workbench uses CLAD's SimpleVertexBaseColor material. LEAF supplies the test framework. See the [upstream framework and icon notices](SPECS-NOTICES.md) for the corresponding upstream projects. Third-party assets and packages retain their own terms.

Preview can demonstrate a sequence of virtual actions. Reliable tracking of real objects through occlusion and comfort on physical glasses remain untested.
