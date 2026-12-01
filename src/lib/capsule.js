import RAPIER from '@dimforge/rapier2d-compat';

/** カプセルの半径 */
export const R = 0.5;
/** 中の玉の半径（カプセルの内側に収まる大きさ） */
export const RB = 0.45;
/** カプセルのまっすぐな部分の長さの半分 */
export const HC = 0.9;
/** 玉の重さ（カプセル本体の重さを1としたときの何倍か） */
export const MASS = 5;

/**
 * 摩擦を大きくして、床の上で滑らないようにする
 * @param {RAPIER.ColliderDesc} desc - 形の設定
 * @returns {RAPIER.ColliderDesc} 摩擦を設定した形の設定
 */
export const withFriction = desc => desc
    .setFriction(8)
    // 床と触れたとき、大きいほうの摩擦を使う
    .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Max);

/**
 * カプセル本体を作る
 * @param {RAPIER.World} world - 物理演算の世界
 * @param {number} x - 中心のX座標
 * @param {number} y - 中心のY座標
 * @param {number} angle - 傾き（ラジアン）
 * @returns {RAPIER.RigidBody} カプセル本体
 */
export function createCapsuleBody(world, x, y, angle) {
    const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(x, y)
            .setRotation(angle)
            .setAngularDamping(1) // 回転に少しブレーキをかける
            .setCanSleep(false)
    );

    // カプセルの形を付ける。カプセルの向きは縦（上下）方向になる
    world.createCollider(
        withFriction(RAPIER.ColliderDesc.capsule(HC, R).setMass(1)),
        body
    );
    return body;
}

/**
 * 中の玉を作る
 * @param {RAPIER.World} world - 物理演算の世界
 * @param {number} x - 中心のX座標
 * @param {number} y - 中心のY座標
 * @param {number} angle - 傾き（カプセルと同じにする）
 * @returns {RAPIER.RigidBody} 玉
 */
export function createBallBody(world, x, y, angle) {
    const body = world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(x, y)
            .setRotation(angle)
            .setCanSleep(false)
    );

    // 重さだけを持たせる。setCollisionGroups(0) で何ともぶつからないようにする
    world.createCollider(
        RAPIER.ColliderDesc.ball(RB).setMass(MASS).setCollisionGroups(0),
        body
    );
    return body;
}

/**
 * 玉をプリズマティックジョイントでカプセルにつなぐ
 * @param {RAPIER.World} world - 物理演算の世界
 * @param {RAPIER.RigidBody} capsuleBody - カプセル本体
 * @param {RAPIER.RigidBody} ballBody - 玉
 * @returns {RAPIER.ImpulseJoint} 作ったつなぎ目
 */
export function connectBall(world, capsuleBody, ballBody) {
    // 決まった1つの向きにだけ動けるようにつなぐ（プリズマティックジョイント）
    const joint = RAPIER.JointData.prismatic(
        { x: 0, y: 0 }, // カプセル側の基準（カプセルの中心）
        { x: 0, y: 0 }, // 玉側の基準（玉の中心）
        { x: 0, y: 1 }  // 動ける向き（カプセルの長い方向）
    );

    // 玉が動ける範囲を、カプセルの両端までにする
    joint.limitsEnabled = true;
    joint.limits = [-HC, HC];

    return world.createImpulseJoint(joint, capsuleBody, ballBody, true);
}

/**
 * 玉が入ったカプセルを作る
 * @param {RAPIER.World} world - 物理演算の世界
 * @param {number} x - カプセルの中心のX座標
 * @param {number} groundY - 床の高さ
 * @returns {{capsuleBody: RAPIER.RigidBody, ballBody: RAPIER.RigidBody}} カプセルと玉
 */
export function createTumblingCapsule(world, x, groundY) {
    const angle = -1.0; // 前に傾けて置く

    // 下側の丸いふたが床に触れる高さに置く
    const y = groundY + R + HC * Math.cos(angle) + 0.02;

    // カプセルの長い方向
    const ax = -Math.sin(angle);
    const ay = Math.cos(angle);

    const capsuleBody = createCapsuleBody(world, x, y, angle);
    // 玉は上側の端に置く
    const ballBody = createBallBody(world, x + ax * HC, y + ay * HC, angle);
    connectBall(world, capsuleBody, ballBody);

    return { capsuleBody, ballBody };
}

/**
 * 玉がカプセルの中心から長い方向にどれだけ離れているかを求める
 * @param {RAPIER.RigidBody} capsuleBody - カプセル本体
 * @param {RAPIER.RigidBody} ballBody - 玉
 * @returns {number} カプセルの中心から玉までの距離（-HC 〜 HC）
 */
export function ballOffset(capsuleBody, ballBody) {
    const p = capsuleBody.translation();
    const angle = capsuleBody.rotation();
    const b = ballBody.translation();
    const s = -(b.x - p.x) * Math.sin(angle) + (b.y - p.y) * Math.cos(angle);
    return Math.max(-HC, Math.min(HC, s));
}
