// =============================================================================
// T1_selection.java   （交付文件名；类名必须叫 VisionTargetSelector，见下）
//
// 说明：Java 要求 public 类名与文件名一致，所以这份代码放进 teamcode 时要么
//      改名为 VisionTargetSelector.java，要么把 class 前的 public 去掉（同包内
//      使用）。除文件名外，下面是真实的 FTC SDK 12.0 Java 代码，不是伪代码。
//
// 依赖包：org.firstinspires.ftc.vision.apriltag（SDK 12.0）
//
// 【本文件对 SDK 12 的三处假设，编译前请对照你装的 SDK 版本核对一次】
//   1. AprilTagDetection 有嵌套子类 `AprilTagDetection.Cluster`（cluster 观测），
//      cluster 子类上有 `percentClusterFound` 字段/取值；单 tag 走基类。
//      如果你们的 SDK 里它叫别的名字（例如顶层类 AprilTagClusterDetection），
//      只需要改标了 [ADAPTER] 的三个 helper，其余逻辑不用动。
//   2. AprilTagDetection.metadata 可能是 null（cluster 观测可能没有 metadata），
//      metadata.name 也可能为 null —— 这里全部做了判空。
//   3. ftcPose 的长度单位是 inch、角度单位是 degree；bearing 的正负号方向各版本
//      有过差异，用 BEARING_SIGN 常量兜住，需实测确认。
//
// 所有标了 [需实测] 的常量都必须用真车日志标定，不要照抄。
// =============================================================================
package org.firstinspires.ftc.teamcode.vision;

import org.firstinspires.ftc.vision.apriltag.AprilTagDetection;
import org.firstinspires.ftc.vision.apriltag.AprilTagMetadata;
import org.firstinspires.ftc.vision.apriltag.AprilTagPoseFtc;

import java.util.List;
import java.util.Locale;

/**
 * 从一帧 AprilTag 检测结果里选出一个"最佳 cluster"，并用 3 帧滞回锁靶。
 *
 * <p>用法（每个 OpMode 循环调用一次）：
 * <pre>
 *   VisionTargetSelector sel = new VisionTargetSelector("R");   // 红方
 *   Target t = sel.select(aprilTag.getDetections());
 *   if (t != null) {
 *       turret.setPosition(degToServo(t.bearingDeg + CAM_MOUNT_YAW_DEG));
 *       flywheel.setTargetVelocity(rpmForRange(t.rangeIn));
 *   }
 * </pre>
 *
 * <p>线程模型：{@link #select(List)} 只能在 OpMode 的主循环线程里调用；不要在
 * vision 回调里再调一次。内部状态只在 select() 里更新，getter 只读快照。
 *
 * <p>状态机：
 * <pre>
 *   locked == null --(任一帧出现合格目标)--> 直接锁定（快速捕获）
 *   locked != null --(同一 tag 仍可见)--> 刷新 bearing/range，清 pending
 *   locked != null --(别的 tag 连续 3 帧比它高 SWITCH_SCORE_MARGIN 分)--> 切换
 *   locked != null --(当前 tag 丢了)--> 宽限 LOST_GRACE_FRAMES 帧，仍看不到就丢锁；
 *                     宽限期内如果新目标已连续确认 3 帧，也可以提前接管
 * </pre>
 */
public final class VisionTargetSelector {

    // =========================================================================
    // 1) 可调常量（全部 需实测；每个都标了单位，因为单位混淆是这块最大的坑）
    // =========================================================================

    /** 愿意开火的最大距离 [inch]。ftcPose 的 range 是 inch，不是 cm。 需实测 */
    private static final double MAX_RANGE_IN = 144.0;

    /** |roll| 超过它认为 tag 不朝向相机 / 不竖直 [deg]。 需实测 */
    private static final double MAX_ABS_ROLL_DEG = 90.0;

    /** cluster 可见比例门槛 [%]，取值 0..100。 需实测（和识别率、误检率一起定） */
    private static final double MIN_CLUSTER_FOUND_PCT = 60.0;

    /**
     * [需实测] percentClusterFound 的单位：SDK 12 的不同构建里出现过 0..1 和 0..100
     * 两种。打印一次"完整可见 cluster"的原始值即可确定；选错会让过滤要么全灭、
     * 要么形同虚设（这正是 T2 里那条 bug 的根源）。
     */
    private static final boolean CLUSTER_FOUND_IS_FRACTION = false;

    /** 只接受 cluster 观测；置 false 时单 tag 观测也可当目标（用于调试/降级）。 */
    private static final boolean REQUIRE_CLUSTER = true;

    /** 打分权重，三者之和为 1.0。 需实测（试出来的手感比公式更重要） */
    private static final double W_RANGE = 0.50;
    private static final double W_AIM = 0.35;
    private static final double W_QUALITY = 0.15;

    /** 打分用的半视场角 [deg]：|bearing| 超过它 aim 项按 0 计。 需实测（= 云台/相机视场一半） */
    private static final double SCORE_FOV_HALF_DEG = 30.0;

    /** 新目标必须连续这么多帧得分更高才允许切换。题目要求 3。 */
    private static final int SWITCH_CONFIRM_FRAMES = 3;

    /** 切换所需的分数优势（0..1 归一化分）。太小=抖，太大=换不了靶。 需实测 */
    private static final double SWITCH_SCORE_MARGIN = 0.05;

    /** 当前目标彻底看不见后，还能"记住"它多少帧（防止一帧漏检就丢锁）。 需实测 */
    private static final int LOST_GRACE_FRAMES = 3;

    /** decisionMargin 低于它视为可疑检测（反光/半遮挡常见低 margin）。 需实测 */
    private static final double MIN_DECISION_MARGIN = 25.0;

    /** 超过这个帧年龄（ns）的检测视为过期，不参与选靶。≈ 120 ms。 需实测 */
    private static final long MAX_FRAME_AGE_NS = 120_000_000L;

    /**
     * bearing 的符号：[需实测] 把 tag 放在相机正右方，打印 bearing：
     * 若为正说明 +1 的约定成立；若为负就把这个常量改成 -1.0。
     */
    private static final double BEARING_SIGN = 1.0;

    // =========================================================================
    // 2) 状态
    // =========================================================================

    /** 阵营前缀，必然是大写单字符 "R" / "B"。 */
    private final String alliancePrefix;

    /** 当前锁定的目标快照；null = 没有目标。 */
    private Target locked;

    /** 正在争取切换过去的候选。 */
    private Target pending;
    private int pendingFrames;

    /** locked 连续多少帧没被真正看到（0 = 本帧看到了）。 */
    private int ageFrames;

    /** 自增帧号，仅用于日志/调试。 */
    private long frameSeq;

    /** 本帧统一的"现在"，避免循环里多次取 System.nanoTime() 造成自相矛盾。 */
    private long nowNanos;

    /**
     * @param alliancePrefix "R" 或 "B"（大小写均可，内部转大写）
     */
    public VisionTargetSelector(String alliancePrefix) {
        if (alliancePrefix == null || alliancePrefix.trim().isEmpty()) {
            throw new IllegalArgumentException("alliancePrefix 不能为空");
        }
        this.alliancePrefix = alliancePrefix.trim().toUpperCase(Locale.US);
    }

    // =========================================================================
    // 3) 主入口
    // =========================================================================

    /**
     * 处理一帧检测，返回当前应锁定的目标（含滞回）。无合格目标时返回 null。
     *
     * @param detections 直接传 {@code aprilTagProcessor.getDetections()}，允许 null
     * @return 锁定的 Target 快照，或 null
     */
    public Target select(List<AprilTagDetection> detections) {
        frameSeq++;
        nowNanos = System.nanoTime();

        Target bestOverall = null;   // 全帧最高分
        Target bestLocked = null;    // 与当前锁定 tag 同 id 的最高分（用于刷新）

        if (detections != null) {
            for (int i = 0; i < detections.size(); i++) {
                Target t = toTarget(detections.get(i));
                if (t == null) {
                    continue;
                }
                if (bestOverall == null || t.score > bestOverall.score) {
                    bestOverall = t;
                }
                if (locked != null && t.tagId == locked.tagId) {
                    if (bestLocked == null || t.score > bestLocked.score) {
                        bestLocked = t;
                    }
                }
            }
        }

        // ---- 状态 A：没有锁定目标 -> 快速捕获（1 帧即可；想更稳可要求 2 帧）----
        if (locked == null) {
            clearPending();
            if (bestOverall != null) {
                locked = bestOverall;
                ageFrames = 0;
            }
            return locked;
        }

        // ---- 状态 B：锁定目标本帧可见 -> 刷新，并评估是否切换 ----
        if (bestLocked != null) {
            ageFrames = 0;
            boolean challengerIsBetter = bestOverall != null
                    && bestOverall.tagId != bestLocked.tagId
                    // 滞回：必须高出 MARGIN 分才算"更高"，否则在 0.01 的分差上来回切
                    && bestOverall.score > bestLocked.score + SWITCH_SCORE_MARGIN;

            if (challengerIsBetter) {
                if (pending != null && pending.tagId == bestOverall.tagId) {
                    pendingFrames++;
                } else {
                    pending = bestOverall;
                    pendingFrames = 1;
                }
                if (pendingFrames >= SWITCH_CONFIRM_FRAMES) {
                    locked = bestOverall;   // 连续 3 帧胜出 -> 正式切换
                    ageFrames = 0;
                    clearPending();
                } else {
                    locked = bestLocked;    // 还在确认期 -> 保持当前目标（关键：别动）
                }
            } else {
                clearPending();
                locked = bestLocked;
            }
            return locked;
        }

        // ---- 状态 C：锁定目标本帧不可见 ----
        ageFrames++;
        if (ageFrames > LOST_GRACE_FRAMES) {
            // 宽限期用尽：丢锁。有别的目标就直接接管，没有就返回 null。
            clearPending();
            locked = bestOverall;
            ageFrames = 0;
            return locked;
        }

        // 宽限期内：暂时保持旧目标（云台别乱动），但允许已确认的新目标提前接管。
        if (bestOverall != null) {
            if (pending != null && pending.tagId == bestOverall.tagId) {
                pendingFrames++;
            } else {
                pending = bestOverall;
                pendingFrames = 1;
            }
            if (pendingFrames >= SWITCH_CONFIRM_FRAMES) {
                locked = bestOverall;
                ageFrames = 0;
                clearPending();
            }
        } else {
            clearPending();
        }
        return locked;
    }

    /** 阶段切换（auto<->teleop）时清状态，避免带着旧锁定进新阶段。 */
    public void reset() {
        locked = null;
        clearPending();
        ageFrames = 0;
        frameSeq = 0L;
    }

    // =========================================================================
    // 4) 筛选 + 打分
    // =========================================================================

    /** 把一个原始检测变成候选；任何一项不合格返回 null。 */
    private Target toTarget(AprilTagDetection d) {
        if (d == null) {
            return null;
        }

        // (a) metadata 判空：SDK 12 的 cluster 观测可能没有 metadata，name 也可能为 null。
        final AprilTagMetadata meta = d.metadata;
        if (meta == null || meta.name == null) {
            return null;
        }
        // 用 Locale.US 防止土耳其语等 locale 下 toUpperCase 的 i/I 异常。
        final String name = meta.name.trim().toUpperCase(Locale.US);
        if (!name.startsWith(alliancePrefix)) {
            return null;
        }

        // (b) 单 tag / cluster 两种子类。cluster 才带 percentClusterFound。
        //     [ADAPTER] 子类名以你装的 SDK 为准。
        final boolean isCluster = d instanceof AprilTagDetection.Cluster;
        if (REQUIRE_CLUSTER && !isCluster) {
            return null;
        }

        // (c) 新鲜度：拿一帧 200ms 前的检测去驱动云台等于开环乱打。
        if (d.frameAcquisitionNanoTime != 0L
                && nowNanos - d.frameAcquisitionNanoTime > MAX_FRAME_AGE_NS) {
            return null;
        }

        // (d) 误检护栏：hamming 必须 0，decisionMargin 要够。
        if (d.hamming != 0) {
            return null;
        }
        if ((double) d.decisionMargin < MIN_DECISION_MARGIN) {
            return null;
        }

        // (e) 位姿判空 + 数值有效性。
        final AprilTagPoseFtc pose = d.ftcPose;
        if (pose == null) {
            return null;
        }
        // 注意：NaN 参与的所有比较都是 false，所以 NaN 必须显式拒掉，
        // 否则 `Math.abs(NaN) > 90` 为 false，"过滤"会放过它（见 T2 第 6 条）。
        if (!isFinite(pose.bearing) || !isFinite(pose.range) || !isFinite(pose.roll)) {
            return null;
        }

        // (f) 朝向过滤：|roll| < 90 度。 需实测：cluster 的 roll 可能是合成立方体
        //     姿态，未必等于单 tag 的滚转；标定前先打印原始 roll 看分布。
        if (Math.abs(pose.roll) >= MAX_ABS_ROLL_DEG) {
            return null;
        }

        // (g) 射程过滤。range <= 0 一定是坏数据。
        if (pose.range <= 0.0 || pose.range > MAX_RANGE_IN) {
            return null;
        }

        // (h) cluster 可见比例门槛。
        final double pct = clusterFoundPercentOf(d, isCluster);
        if (pct < MIN_CLUSTER_FOUND_PCT) {
            return null;
        }

        final double candidateScore = score(pose.bearing, pose.range, pct);
        return new Target(d.id, name, pose.bearing, pose.range, pct, candidateScore, nowNanos);
    }

    /**
     * [ADAPTER] 取 cluster 的可见比例，并统一成 0..100 的百分数。
     * 单 tag 观测没有"cluster 完整度"概念，按 100% 处理。
     */
    private static double clusterFoundPercentOf(AprilTagDetection d, boolean isCluster) {
        if (!isCluster) {
            return 100.0;
        }
        // [ADAPTER] 字段名以 SDK 为准（percentClusterFound / getPercentClusterFound()）。
        final AprilTagDetection.Cluster cluster = (AprilTagDetection.Cluster) d;
        double raw = cluster.percentClusterFound;
        if (!isFinite(raw)) {
            return 0.0;
        }
        if (CLUSTER_FOUND_IS_FRACTION) {
            raw *= 100.0;
        }
        return raw;
    }

    /**
     * 归一化到 0..1 的综合分：越近、越靠近光轴中心、可见比例越高 -> 分越高。
     */
    private double score(double bearingDeg, double rangeIn, double pct) {
        final double rangeScore = clamp01(1.0 - rangeIn / MAX_RANGE_IN);
        final double aimScore = clamp01(1.0 - Math.abs(bearingDeg) / SCORE_FOV_HALF_DEG);
        final double qualityScore = clamp01(pct / 100.0);
        return W_RANGE * rangeScore + W_AIM * aimScore + W_QUALITY * qualityScore;
    }

    // =========================================================================
    // 5) 对外输出：bearing / range / age （云台、飞轮用）
    // =========================================================================

    /** 是否有可用锁定目标。宽限期内也算"有"（给云台 hold 用）。 */
    public boolean isLocked() {
        return locked != null && ageFrames <= LOST_GRACE_FRAMES;
    }

    /** 本帧是否真的看到了锁定目标（飞轮判断"能不能开火"用这个）。 */
    public boolean isSeenThisFrame() {
        return locked != null && ageFrames == 0;
    }

    /** 相机坐标系下的水平角 [deg]，正负见 {@link #BEARING_SIGN}。无目标返回 NaN。 */
    public double getBearingDeg() {
        return locked == null ? Double.NaN : locked.bearingDeg;
    }

    /** 直线距离 [inch]。无目标返回 NaN。 */
    public double getRangeInches() {
        return locked == null ? Double.NaN : locked.rangeIn;
    }

    /** 锁定目标有多少帧没被看到了（0 = 当前帧可见）。 */
    public int getAgeFrames() {
        return locked == null ? Integer.MAX_VALUE : ageFrames;
    }

    /** 距离上次真正看到锁定目标过去了多少 ms（检测时间戳比较，不受循环抖动影响）。 */
    public double getAgeMillis() {
        if (locked == null) {
            return Double.POSITIVE_INFINITY;
        }
        return (nowNanos - locked.seenAtNanos) / 1e6;
    }

    /** 锁定目标的 tag id；无目标返回 -1。 */
    public int getLockedTagId() {
        return locked == null ? -1 : locked.tagId;
    }

    /** 锁定目标的 name；无目标返回 null。 */
    public String getLockedTagName() {
        return locked == null ? null : locked.tagName;
    }

    /** 锁定目标的可见比例 [%]；无目标返回 NaN。 */
    public double getLockedClusterFoundPct() {
        return locked == null ? Double.NaN : locked.clusterFoundPct;
    }

    public String getAlliancePrefix() {
        return alliancePrefix;
    }

    public long getFrameSeq() {
        return frameSeq;
    }

    /**
     * 把相机系 bearing 换算成"目标相对车头/云台当前朝向"的角度 [deg]，云台控制器用。
     *
     * <p>注意坐标系：ftcPose.bearing 是相对相机光轴的，不是相对场地的。所以这里
     * <b>不能</b> 再减机器人 heading（T2 的 bug 正是这么写错的）。
     *
     * @param cameraMountYawDeg 相机光轴相对车头的固定偏角 [deg]，机械安装决定，需实测
     */
    public double getTurretRelativeBearingDeg(double cameraMountYawDeg) {
        if (locked == null) {
            return Double.NaN;
        }
        return normalizeDeg(BEARING_SIGN * locked.bearingDeg + cameraMountYawDeg);
    }

    // =========================================================================
    // 6) 小工具
    // =========================================================================

    private void clearPending() {
        pending = null;
        pendingFrames = 0;
    }

    private static boolean isFinite(double v) {
        return !Double.isNaN(v) && !Double.isInfinite(v);
    }

    private static double clamp01(double v) {
        if (v < 0.0) {
            return 0.0;
        }
        return v > 1.0 ? 1.0 : v;
    }

    /** 归一化到 (-180, 180]。 */
    public static double normalizeDeg(double deg) {
        double a = deg % 360.0;
        if (a <= -180.0) {
            a += 360.0;
        } else if (a > 180.0) {
            a -= 360.0;
        }
        return a;
    }

    // =========================================================================
    // 7) 不可变的目标快照（云台/飞轮/telemetry 都读它，避免读到半更新状态）
    // =========================================================================

    public static final class Target {
        /** AprilTag id。 */
        public final int tagId;
        /** metadata.name，已大写，如 "R3"。 */
        public final String tagName;
        /** 相机系水平角 [deg]。 */
        public final double bearingDeg;
        /** 直线距离 [inch]。 */
        public final double rangeIn;
        /** cluster 可见比例 [%]。 */
        public final double clusterFoundPct;
        /** 0..1 归一化综合分，越大越优先。 */
        public final double score;
        /** 该次观测的 System.nanoTime()，用于算 age。 */
        public final long seenAtNanos;

        Target(int tagId, String tagName, double bearingDeg, double rangeIn,
               double clusterFoundPct, double score, long seenAtNanos) {
            this.tagId = tagId;
            this.tagName = tagName;
            this.bearingDeg = bearingDeg;
            this.rangeIn = rangeIn;
            this.clusterFoundPct = clusterFoundPct;
            this.score = score;
            this.seenAtNanos = seenAtNanos;
        }

        @Override
        public String toString() {
            return String.format(Locale.US,
                    "Target{id=%d name=%s bearing=%.1fdeg range=%.1fin pct=%.0f%% score=%.3f}",
                    tagId, tagName, bearingDeg, rangeIn, clusterFoundPct, score);
        }
    }
}
