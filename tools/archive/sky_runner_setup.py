from pathlib import Path
from textwrap import dedent

PROMPT = r"""
MASTER GAME TRANSFORMATION PROMPT — SKY RUNNER 3D

ROLE:
Act as a world-class AAA game developer, senior Three.js engineer,
3D character artist, UI/UX architect and mobile optimization specialist.

MISSION:
Transform the existing SKY RUNNER game into a premium,
immersive, visually distinctive 3D endless runner.

IMPORTANT:
Do not destroy existing functionality.
Do not replace the game with a static mockup.
Inspect the complete project before modifying anything.

1. PROJECT INSPECTION
- Inspect all project folders and source files.
- Identify Three.js, libraries and dependencies.
- Understand movement, collisions, scoring and coins.
- Identify bugs and performance issues.
- Create an implementation plan.
- Preserve all working functionality.

2. REALISTIC 3D HUMAN CHARACTER
Replace the basic character with a premium realistic 3D human.

Requirements:
- Realistic human proportions and anatomy.
- GLTF/GLB character support.
- Futuristic athletic clothing.
- Detailed face, hair and shoes.
- Natural running animation.
- Smooth jumping, sliding and turning.
- Realistic materials and shadows.
- Stable third-person camera.
- Never allow the camera to flip upside down.
- Character must remain correctly grounded.

If no realistic model exists, create a temporary procedural
character and prepare the architecture for a professional GLB model.

3. NEXT-GENERATION ENVIRONMENT
Create an immersive futuristic world featuring:
- Massive futuristic buildings.
- Detailed architecture.
- Dynamic lighting.
- Atmospheric fog.
- Realistic materials and reflections.
- Animated environmental objects.
- Glowing energy gates.
- Beautiful distant scenery.

Create five different worlds:
1. Neon Cyber City.
2. Futuristic Desert.
3. Floating Sky Islands.
4. Underground Technology City.
5. Space Station.

Each world must have its own visual identity.

4. PREMIUM GAME INTERFACE
Completely redesign the HUD.

Include:
- Animated score counter.
- Coin counter.
- Distance indicator.
- Combo multiplier.
- Energy meter.
- Special ability indicator.
- Pause menu.
- Settings menu.
- Mission progress.
- Level progression.

Design:
- Premium futuristic visual identity.
- Dark transparent surfaces.
- Electric cyan, violet and subtle magenta.
- Excellent typography.
- Smooth animations.
- Responsive mobile layout.
- No overlapping elements.
- Clear and readable information.

5. ETHICAL PLAYER ENGAGEMENT
Implement:
- Optional daily challenges.
- Achievement system.
- Unlockable character outfits.
- Collectible items.
- Progressive difficulty.
- Skill-based missions.
- Reward animations.
- Combo system.
- Special abilities.
- Personal records.
- Optional daily rewards.

Avoid manipulative monetization or artificial pressure.

6. ADVANCED GAMEPLAY
Implement genuinely playable mechanics:
- Magnetic coin collection.
- Temporary speed boost.
- Protective shield.
- Slow-motion ability.
- Double jump.
- Energy portals.
- Moving obstacles.
- Dynamic obstacle combinations.
- Special challenge sections.

7. CINEMATIC EFFECTS
Add:
- Particle effects.
- Motion trails.
- Dynamic shadows.
- Subtle camera shake.
- Smooth camera transitions.
- Environmental animations.
- Coin pickup effects.
- Speed-based visual feedback.
- Premium transitions.

Never obscure obstacles or gameplay information.

8. MOBILE PERFORMANCE
Optimize for Android devices.

Requirements:
- Efficient geometry and textures.
- Object pooling.
- Optimized draw calls.
- Avoid unnecessary memory allocation.
- Limit device pixel ratio appropriately.
- Scalable graphics settings.
- Responsive touch controls.
- Correct screen resizing.
- Target stable 60 FPS where hardware permits.

9. AUDIO
Create a professional audio system:
- Running sounds.
- Coin collection sounds.
- Jump and landing sounds.
- Ability sounds.
- Achievement sounds.
- Ambient environment.
- Dynamic music transitions.
- Volume and mute settings.

10. ENGINEERING RULES
- Preserve the existing technology stack.
- Avoid unnecessary dependencies.
- Every visible button must work.
- No fake functionality.
- Maintain modular clean code.
- Prevent memory leaks.
- Avoid duplicated event listeners.
- Handle missing assets gracefully.
- Maintain reliable collision detection.
- Maintain correct camera orientation.
- Preserve responsive gameplay.

11. TESTING
After implementation:
- Run the application.
- Test the complete gameplay loop.
- Test mobile touch controls.
- Test keyboard controls.
- Test jumping and sliding.
- Test lane switching.
- Test collisions.
- Test coins and scoring.
- Test pause and resume.
- Check responsive layout.
- Inspect console errors.
- Fix broken assets.
- Verify mobile performance.

Never claim a feature is complete unless it has
actually been implemented and tested.

FINAL OBJECTIVE:
SKY RUNNER must feel like a premium modern 3D mobile game.

Prioritize:
- Realistic 3D character.
- Cinematic environments.
- Professional interface.
- Smooth animations.
- Immersive gameplay.
- Excellent mobile performance.
- Distinctive visual identity.

WORKFLOW:
First inspect the project and present a detailed implementation plan.
Then implement changes incrementally.
Preserve existing functionality.
Test each major feature before proceeding.
Do not make destructive changes without understanding the codebase.

Start by analyzing the existing project.
"""

def main():
    project = Path.cwd()

    print("\n=== SKY RUNNER 3D TRANSFORMATION ===")
    print("Project directory:", project)

    if not (project / "package.json").exists():
        print("\nWARNING: package.json was not found.")
        print("Make sure you are inside the actual game project folder.")

    output = project / "SKY_RUNNER_MASTER_PROMPT.md"

    output.write_text(
        dedent(PROMPT).strip() + "\n",
        encoding="utf-8"
    )

    print("\nSUCCESS!")
    print("Prompt saved successfully:")
    print(output)
    print("\nFile size:", output.stat().st_size, "bytes")
    print("\nNext step:")
    print("Give SKY_RUNNER_MASTER_PROMPT.md to your AI coding agent.")
    print("Ask it to inspect the project before editing any files.")
    print("\nNo game source files have been modified.")

if __name__ == "__main__":
    main()
