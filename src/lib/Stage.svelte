<script>
    import { onMount } from 'svelte';
    import * as THREE from 'three';
    import RAPIER from '@dimforge/rapier2d-compat';
    import { createTumblingCapsule, ballOffset } from './capsule.js';
    import { createCapsuleView } from './capsuleView.js';
    import { createCourseBody, createCourseView, PERIOD, STEP_H } from './course.js';

    /**
     * @typedef {Object} Props
     * @property {number} angle - 坂の角度（度）
     * @property {boolean} solid - trueで不透明、falseで半透明
     */

    /** @type {Props} */
    let { angle, solid } = $props();

    /** 重力の強さ */
    const G = 9.81;
    /** 時間の進み方の倍率（本物の小さなカプセルに近い速さにする） */
    const SPEED = 4;

    /** @type {HTMLDivElement} 描画先の要素 */
    let stage;
    /** @type {ReturnType<typeof createCapsuleView> | null} カプセルの見た目 */
    let view = $state(null);
    /** 読み込みに失敗したかどうか */
    let failed = $state(false);

    // 半透明・不透明が切り替わったら、見た目に反映する
    $effect(() => {
        view?.setSolid(solid);
    });

    /**
     * 角度（度）を、右下がりの傾き（ラジアン）に変換する
     * @param {number} deg - 角度（度）
     * @returns {number} 傾き（ラジアン）
     */
    const toTilt = deg => -deg * Math.PI / 180;

    onMount(() => {
        let renderer;
        let resizeObserver;
        let world;

        (async () => {
            await RAPIER.init();

            // 描画の準備
            renderer = new THREE.WebGLRenderer({ antialias: true });
            renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
            stage.prepend(renderer.domElement);

            const scene = new THREE.Scene();
            scene.background = new THREE.Color().setStyle(getComputedStyle(stage).backgroundColor);
            const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);

            // 坂の傾きに合わせて回すまとまり
            const worldGroup = new THREE.Group();
            scene.add(worldGroup);

            // 物理演算の世界
            let tilt = toTilt(angle);
            world = new RAPIER.World({ x: -G * Math.sin(tilt), y: -G * Math.cos(tilt) });
            world.timestep = 1 / 240;

            // 床とカプセル
            createCourseBody(world);
            const course = createCourseView();
            worldGroup.add(course.group);

            const { capsuleBody, ballBody } = createTumblingCapsule(world, 3, STEP_H);
            const capsuleView = createCapsuleView();
            worldGroup.add(capsuleView.group);
            view = capsuleView;

            /** カプセルが進んだ区間の数 */
            let k = 0;

            /**
             * カプセルと玉をまとめてずらす
             * @param {number} dx - X方向にずらす量
             * @param {number} dy - Y方向にずらす量
             */
            const shift = (dx, dy) => {
                for (const body of [capsuleBody, ballBody]) {
                    const t = body.translation();
                    body.setTranslation({ x: t.x + dx, y: t.y + dy }, true);
                }
            };

            // 画面サイズに合わせる
            const fit = () => renderer.setSize(stage.clientWidth, stage.clientHeight, false);
            resizeObserver = new ResizeObserver(fit);
            resizeObserver.observe(stage);
            fit();

            const clock = new THREE.Clock();
            const ballPos = new THREE.Vector3();
            let acc = 0;

            renderer.setAnimationLoop(() => {
                const dt = Math.min(clock.getDelta(), 1 / 20);

                // 坂の角度をなめらかに目標へ近づけ、重力の向きを変える
                tilt += (toTilt(angle) - tilt) * (1 - Math.exp(-3 * dt));
                world.gravity = { x: -G * Math.sin(tilt), y: -G * Math.cos(tilt) };

                // 物理演算を進める
                acc += dt * SPEED;
                let n = 0;
                while (acc >= world.timestep && n < 96) {
                    world.step();
                    acc -= world.timestep;
                    n++;

                    // 区間の端を越えたら、1区間分戻して同じ床を繰り返す
                    const x = capsuleBody.translation().x;
                    if (x > PERIOD) {
                        shift(-PERIOD, STEP_H);
                        k++;
                    } else if (x < 0) {
                        shift(PERIOD, -STEP_H);
                        k--;
                    }
                }

                // カプセルと玉の見た目を更新する（戻した分を足して、続いた位置に描く）
                const p = capsuleBody.translation();
                capsuleView.update(
                    p.x + k * PERIOD,
                    p.y - k * STEP_H,
                    capsuleBody.rotation(),
                    ballOffset(capsuleBody, ballBody)
                );
                course.place(k);

                // 坂を傾け、玉が画面の真ん中に来るようにカメラを合わせる
                worldGroup.rotation.z = tilt;
                worldGroup.updateMatrixWorld();
                capsuleView.ball.getWorldPosition(ballPos);

                const w = stage.clientWidth;
                const h = stage.clientHeight;
                const zoom = Math.min(w / 40, h / 26);
                camera.left = -w / 2 / zoom;
                camera.right = w / 2 / zoom;
                camera.top = h / 2 / zoom;
                camera.bottom = -h / 2 / zoom;
                camera.position.set(ballPos.x, ballPos.y, 0);
                camera.updateProjectionMatrix();

                renderer.render(scene, camera);
            });
        })().catch(e => {
            console.error(e);
            failed = true;
        });

        // 画面から外れたら後片付けをする
        return () => {
            renderer?.setAnimationLoop(null);
            renderer?.dispose();
            resizeObserver?.disconnect();
            world?.free();
        };
    });
</script>

<div class="fig" bind:this={stage}>
    {#if failed}
        <div class="err">描画か物理エンジンを読み込めませんでした。別のブラウザで開き直してください。</div>
    {/if}
</div>

<style>
    .fig {
        position: relative;
        height: clamp(340px, 64vh, 680px);
        border-radius: 28px;
        background: var(--stage);
        border: 1px solid var(--line);
        overflow: hidden;
    }

    .fig :global(canvas) {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        display: block;
    }

    .err {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        padding: 24px;
        text-align: center;
        color: var(--mute);
    }
</style>
