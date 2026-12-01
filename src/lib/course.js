import * as THREE from 'three';
import RAPIER from '@dimforge/rapier2d-compat';
import { withFriction } from './capsule.js';
import { basic } from './capsuleView.js';

/** コース1区間の長さ */
export const PERIOD = 40;
/** 段差の位置（区間の始まりからの距離） */
export const STEP_X = 20;
/** 段差の高さ */
export const STEP_H = 15;

/**
 * 1区間分の床を物理演算の世界に作る
 * 高い床（0〜20）→ 段差 → 低い床（20〜40）の形で、カプセルが区間の端を越えたら位置を戻して繰り返す
 * @param {RAPIER.World} world - 物理演算の世界
 */
export function createCourseBody(world) {
    const ground = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());

    /**
     * 箱の形の床を置く
     * @param {number} x1 - 左端
     * @param {number} y1 - 下端
     * @param {number} x2 - 右端
     * @param {number} y2 - 上端
     */
    const box = (x1, y1, x2, y2) => world.createCollider(
        withFriction(
            RAPIER.ColliderDesc.cuboid((x2 - x1) / 2, (y2 - y1) / 2)
                .setTranslation((x1 + x2) / 2, (y1 + y2) / 2)
        ),
        ground
    );

    // 端で位置を戻しても床が途切れないよう、左右に長めに作る
    box(-PERIOD, -2, STEP_X, STEP_H);
    box(STEP_X, -2, PERIOD * 2, 0);
}

/**
 * 床の見た目を作る
 * 1区間分の形を何枚か用意し、カプセルの位置に合わせて並べ直して使う
 * @param {number} [count=6] - 用意する枚数
 * @returns {{group: THREE.Group, place: (k: number) => void}} 見た目と、並べ直す関数
 */
export function createCourseView(count = 6) {
    const group = new THREE.Group();

    // 1区間分の形：高い床 → 段差 → 低い床 → 下まで塗りつぶし
    const shape = new THREE.Shape();
    shape.moveTo(0, STEP_H);
    shape.lineTo(STEP_X, STEP_H);
    shape.lineTo(STEP_X, 0);
    shape.lineTo(PERIOD, 0);
    shape.lineTo(PERIOD, -60);
    shape.lineTo(0, -60);
    shape.lineTo(0, STEP_H);
    const geometry = new THREE.ShapeGeometry(shape);

    const woodMat = basic('#c98d55');
    const edgeMat = basic('#e0ab73');
    const shadeMat = basic('#b77b45');

    const tiles = [];
    for (let i = 0; i < count; i++) {
        const tile = new THREE.Group();
        tile.add(new THREE.Mesh(geometry, woodMat));

        // 床の上面のふち
        const top1 = new THREE.Mesh(new THREE.PlaneGeometry(STEP_X, 0.18), edgeMat);
        top1.position.set(STEP_X / 2, STEP_H - 0.09, 0.01);
        const top2 = new THREE.Mesh(new THREE.PlaneGeometry(PERIOD - STEP_X, 0.18), edgeMat);
        top2.position.set((STEP_X + PERIOD) / 2, -0.09, 0.01);

        // 段差の側面
        const face = new THREE.Mesh(new THREE.PlaneGeometry(0.22, STEP_H), shadeMat);
        face.position.set(STEP_X - 0.11, STEP_H / 2, 0.01);

        tile.add(top1, top2, face);
        group.add(tile);
        tiles.push(tile);
    }

    /**
     * カプセルがいる区間のまわりに床を並べる
     * @param {number} k - カプセルが進んだ区間の数
     */
    function place(k) {
        tiles.forEach((tile, i) => {
            const j = k - 2 + i;
            tile.position.set(j * PERIOD, -j * STEP_H, 0);
        });
    }

    return { group, place };
}
