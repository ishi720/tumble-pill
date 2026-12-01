<script>
    import Stage from './lib/Stage.svelte';

    /** 坂の角度（度）。12°〜32°なら転がり続ける */
    let angle = $state(23);
    /** trueで不透明、falseで半透明 */
    let solid = $state(true);
</script>

<div class="band">
    <header>
        <h1>ぱたぱたカプセル</h1>
    </header>

    <Stage {angle} {solid} />

    <div class="ctl">
        <label class="rng">
            坂の角度
            <input type="range" min="12" max="32" step="1" bind:value={angle}>
            <output>{angle}°</output>
        </label>

        <div class="grp" role="group" aria-label="カプセルの見え方">
            <button aria-pressed={!solid} onclick={() => (solid = false)}>半透明</button>
            <button aria-pressed={solid} onclick={() => (solid = true)}>不透明</button>
        </div>
    </div>
</div>

<style>
    .band {
        padding: clamp(20px, 3.5vw, 48px) max(4vw, 14px);
        max-width: 1240px;
        margin: 0 auto;
    }

    header {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 6px 18px;
        margin-bottom: 16px;
    }

    h1 {
        font-size: clamp(30px, 5vw, 44px);
        line-height: 1.05;
        margin: 0;
        font-weight: 800;
    }

    header p {
        margin: 0;
        color: var(--mute);
        font-size: 15px;
        max-width: 62ch;
    }

    .ctl {
        display: flex;
        flex-wrap: wrap;
        gap: 14px 24px;
        align-items: center;
        margin-top: 18px;
    }

    .grp {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
    }

    .rng {
        display: flex;
        align-items: center;
        gap: 10px;
        font-size: 14px;
        font-weight: 700;
    }

    .rng output {
        font-variant-numeric: tabular-nums;
        min-width: 2.5em;
        text-align: right;
        color: var(--mute);
        font-weight: 400;
    }

    input[type=range] {
        width: 180px;
        accent-color: var(--acc);
        height: 44px;
    }

    button {
        font: inherit;
        font-size: 15px;
        font-weight: 700;
        color: var(--ink);
        background: var(--chip);
        border: 1px solid var(--line);
        border-radius: 99px;
        min-height: 44px;
        padding: 0 18px;
        cursor: pointer;
        transition: transform .12s;
        touch-action: manipulation;
    }

    button:hover {
        border-color: var(--mute);
    }

    button:active {
        transform: scale(.96);
    }

    button[aria-pressed=true] {
        background: var(--ink);
        color: var(--bg);
        border-color: var(--ink);
    }

    input:focus-visible,
    button:focus-visible {
        outline: 3px solid var(--acc);
        outline-offset: 2px;
    }

    @media (prefers-reduced-motion: reduce) {
        button {
            transition: none;
        }
    }
</style>
