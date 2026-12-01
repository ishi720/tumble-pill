import * as THREE from 'three';
import { R, RB, HC } from './capsule.js';

/**
 * カプセルの上半分または下半分の形を作る
 * @param {number} r - 半径
 * @param {number} h - まっすぐな部分の長さの半分
 * @param {number} yCut - 上下の切れ目の位置
 * @param {boolean} upper - trueで上半分（キャップ）、falseで下半分（ボディ）
 * @returns {THREE.Shape} カプセルの半分の形
 */
export function capsuleShape(r, h, yCut, upper) {
    const s = new THREE.Shape();
    if (upper) {
        // 切れ目から上に伸ばし、上端を半円で丸めて戻る
        s.moveTo(r, yCut);
        s.lineTo(r, h);
        s.absarc(0, h, r, 0, Math.PI, false);
        s.lineTo(-r, yCut);
        s.lineTo(r, yCut);
    } else {
        // 切れ目から下に伸ばし、下端を半円で丸めて戻る
        s.moveTo(-r, yCut);
        s.lineTo(-r, -h);
        s.absarc(0, -h, r, Math.PI, Math.PI * 2, false);
        s.lineTo(r, yCut);
        s.lineTo(-r, yCut);
    }
    return s;
}

/**
 * 色を塗るだけの素材を作る
 * @param {string} color - 色
 * @param {number} [opacity=1] - 不透明度
 * @returns {THREE.MeshBasicMaterial} 素材
 */
export const basic = (color, opacity = 1) =>
    new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity });

/**
 * カプセルの輪郭線を作る
 * @param {number} r - 半径
 * @param {boolean} upper - trueで上半分（キャップ）、falseで下半分（ボディ）
 * @returns {THREE.LineLoop} 輪郭線
 */
function outline(r, upper) {
    const points = capsuleShape(r, HC, upper ? -0.05 : 0.45, upper).getPoints(40);
    return new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(points),
        new THREE.LineBasicMaterial({ color: '#10302a', transparent: true, opacity: 0.55 })
    );
}

/**
 * カプセルと玉の見た目を作る
 * @returns {{
 *   group: THREE.Group,
 *   ball: THREE.Group,
 *   setSolid: (solid: boolean) => void,
 *   update: (x: number, y: number, angle: number, offset: number) => void
 * }} 見た目と、それを操作する関数
 */
export function createCapsuleView() {
    /** カプセル全体のまとまり。カプセル本体の位置と傾きをそのまま反映する */
    const group = new THREE.Group();

    // 白いボディ（下半分）。キャップの内側まで伸ばしておく
    const body = new THREE.Mesh(
        new THREE.ShapeGeometry(capsuleShape(R, HC, 0.45, false), 40),
        basic('#ffffff', 0.62)
    );
    body.position.z = 0.1;

    // 中の玉。グレーの円を2枚重ねて縁をつける
    const ball = new THREE.Group();
    ball.position.z = 0.2;
    ball.add(new THREE.Mesh(new THREE.CircleGeometry(RB, 40), basic('#5d666f')));
    const ballInner = new THREE.Mesh(new THREE.CircleGeometry(RB - 0.06, 40), basic('#8d969f'));
    ballInner.position.z = 0.005;
    ball.add(ballInner);

    // 玉が回っているのがわかるように、線を1本入れる
    const ballMark = new THREE.Mesh(new THREE.PlaneGeometry(RB * 1.3, 0.05), basic('#3a4148', 0.45));
    ballMark.position.z = 0.01;
    ball.add(ballMark);

    // 色付きのキャップ（上半分）。少し太くしてボディにかぶせる
    const cap = new THREE.Mesh(
        new THREE.ShapeGeometry(capsuleShape(R + 0.04, HC, -0.05, true), 40),
        basic('#e8434f', 0.72)
    );
    cap.position.z = 0.3;

    // 輪郭線
    const bodyLine = outline(R, false);
    bodyLine.position.z = 0.15;
    const capLine = outline(R + 0.04, true);
    capLine.position.z = 0.35;

    // 奥から順に、ボディ → 玉 → キャップ の順に重ねる
    group.add(body, bodyLine, ball, cap, capLine);

    /**
     * カプセルの見た目を、半透明か不透明に切り替える
     * @param {boolean} solid - trueで不透明、falseで半透明
     */
    function setSolid(solid) {
        body.material.opacity = solid ? 1 : 0.62;
        body.material.color.set(solid ? '#f4f1ea' : '#ffffff');
        cap.material.opacity = solid ? 1 : 0.72;

        // 透けるかどうかの設定を変えたので、素材を更新する
        for (const m of [body.material, cap.material]) {
            m.transparent = !solid;
            m.needsUpdate = true;
        }

        // 不透明のときは中の玉が見えないので、非表示にする
        ball.visible = !solid;
    }

    /**
     * 計算したカプセルと玉の位置を、見た目に反映する
     * @param {number} x - カプセルの中心のX座標
     * @param {number} y - カプセルの中心のY座標
     * @param {number} angle - カプセルの傾き
     * @param {number} offset - カプセルの中心から玉までの距離
     */
    function update(x, y, angle, offset) {
        group.position.set(x, y, 0.5);
        group.rotation.z = angle;

        // 玉をカプセルの長い方向に動かし、転がった分だけ線を回す
        ball.position.y = offset;
        ballMark.rotation.z = -offset / RB;
    }

    return { group, ball, setSolid, update };
}
