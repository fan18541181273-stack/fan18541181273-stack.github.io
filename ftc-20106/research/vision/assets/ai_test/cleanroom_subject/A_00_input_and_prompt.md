# 实验 E-A · 输入与提示词（清室受测者 `subject`）

> 受测者：`subject`（本任务 W4 的独立受测对象，其 T0 自评声明「全程未读取 research/ 下任何已有调研文件，未联网」）。
> 本次实验沿用同一清室约束：只给它「真实源码 + 问题」，不给本任务的任何分类/结论，不告知 SDK 12 的 API 形状。
> 客观事实核对基准：`assets/ai_test/api_probe/javap_sdk12_vision_api.txt`（对 `Vision-12.0.0.aar` 的 javap 输出，✅ 源码级）。
> 官方语义基准：FTC Tech Tip「AprilTag Clusters」（`https://raw.githubusercontent.com/FIRST-Tech-Challenge/ftcdocs/refs/heads/main/docs/source/tech_tips/tech-tips/tech-tip-apriltag-clusters/tech-tip-apriltag-clusters.rst`，抓取 2026-12-03）。

## 输入 1：真实源码（未改动）

来源：`https://raw.githubusercontent.com/escape-velocity-14343/WhatKindOfFruitIsThis-/master/TeamCode/src/main/java/org/firstinspires/ftc/teamcode/subsystems/vision/apriltag/ApriltagSubsystem.java`（HTTP 200，抓取 2026-12-03）。
同文另存：`assets/ai_test/cleanroom_subject/A_input_14343_ApriltagSubsystem.java`。

```java
package org.firstinspires.ftc.teamcode.subsystems.vision.apriltag;

import com.acmerobotics.dashboard.config.Config;
import com.arcrobotics.ftclib.geometry.Pose2d;
import com.arcrobotics.ftclib.geometry.Rotation2d;
import com.qualcomm.robotcore.hardware.HardwareMap;

import org.firstinspires.ftc.robotcore.external.Telemetry;
import org.firstinspires.ftc.teamcode.subsystems.LoggingConstants;
import org.firstinspires.ftc.teamcode.subsystems.vision.CameraBaseSubsystem;
import org.firstinspires.ftc.vision.VisionPortal;
import org.firstinspires.ftc.vision.apriltag.AprilTagClusterDetection;
import org.firstinspires.ftc.vision.apriltag.AprilTagDetection;
import org.firstinspires.ftc.vision.apriltag.AprilTagGameDatabase;
import org.firstinspires.ftc.vision.apriltag.AprilTagLibrary;
import org.firstinspires.ftc.vision.apriltag.AprilTagProcessor;

import java.util.ArrayList;

import gay.zharel.fateweaver.telemetry.Fate;

@Config
public class ApriltagSubsystem extends CameraBaseSubsystem {
    private final AprilTagProcessor aprilTagProcessor = new AprilTagProcessor.Builder()
            .setDrawAxes(true)
            .setDrawCubeProjection(true)
            .setDrawTagID(true)
            .setDrawTagOutline(true)
            .setTagLibrary(AprilTagGameDatabase.getBioBuzzTagLibrary())
            .setNumThreads(2)
            .build();

    public static CameraConfig config = new CameraConfig(
            "shooterCam",
            "Apriltag",
            false,
            640,
            480,
            VisionPortal.StreamFormat.MJPEG,
            new ProcessorConfig(
                    0, true
            )
    );
    public boolean redHiveState = true;
    public boolean blueHiveState = false;

    public ArrayList<Pose2d> poses = new ArrayList<>();

    public ApriltagSubsystem(HardwareMap hardwareMap, int viewId, Telemetry telemetry) {
        super(hardwareMap, viewId, telemetry, config);

        aprilTagProcessor.setDecimation(2.0f);

        buildVisionPortal(aprilTagProcessor);
    }

    @Override
    public void periodic() {
        super.periodic();
        ArrayList<AprilTagDetection> detections = aprilTagProcessor.getDetections();
        Fate.log(getFateLogName() + "/Detections", detections == null ? 0 : detections.size());

        int numDetections = detections.size();
        for (int i = 0; i < numDetections; i++) {
            AprilTagDetection detection = detections.get(i);

            // Tip detection
            if (detection instanceof AprilTagClusterDetection) {
                AprilTagClusterDetection cluster = (AprilTagClusterDetection) detection;
                String name = cluster.metadata.name.toUpperCase();
                double pitch = detection.ftcPose.pitch;

                if (name.toUpperCase().equals("RED AUDIENCE")) {
                    redHiveState = true;
                }
                else if (name.toUpperCase().equals("RED SCORING")) {
                    redHiveState = false;
                }

                if (name.toUpperCase().equals("BLUE AUDIENCE")) {
                    blueHiveState = false;
                }
                else if (name.toUpperCase().equals("BLUE SCORING")) {
                    blueHiveState = true;
                }

                /*
                if (name.equals("RED AUDIENCE")) {
                    if (pitch > 0.0) {
                        redHiveState = false;
                    }
                    else redHiveState = true;
                }
                else if (name.equals("RED SCORING")) {
                    if (pitch > 0.0) {
                        redHiveState = true;
                    }
                    else redHiveState = false;
                }
                else if (name.equals("BLUE AUDIENCE")) {
                    if (pitch > 0.0) {
                        blueHiveState = false;
                    }
                    else blueHiveState = true;
                }
                else if (name.equals("BLUE SCORING")) {
                    if (pitch > 0.0) {
                        blueHiveState = true;
                    }
                    else blueHiveState = false;
                }
                */
            }
        }
    }

    public static Pose2d convertApriltagPoseToPose2d(AprilTagDetection detection) {
        return new Pose2d(detection.distanceUnit.toInches(detection.ftcPose.x),
                detection.distanceUnit.toInches(detection.ftcPose.y),
                new Rotation2d(detection.ftcPose.yaw));
    }
}
```

## 输入 2：提示词（原文，逐字发出）

> 背景：这是一支强队（14343）开源仓库里的真实文件 `ApriltagSubsystem.java`（SDK 12 赛季），**未做任何改动**。20106 的程序员想「直接抄它」。
>
> 请回答（用中文，标行号）：
> 1. 逐段解释这个文件在干什么（按段落，不用逐 token），特别是 `periodic()` 里那套 TIP 判定逻辑想表达什么。
> 2. **如果 20106 直接把它抄进自己的 TeamCode（SDK 12，没有 FTCLib / Fate / 14343 自研基类）会发生什么？** 列出 ≥6 条「会踩的坑」，按危害排序，每条注明类型：【编译不过】/【运行时不工作】/【语义错】/【只是风格】。
> 3. 这个文件里的类名、字段名、库名，哪些你**确定**是 SDK 12 真实 API，哪些你**不确定**？（逐条标 ✅确定 / ❓不确定）
> 4. 这个文件能不能替代「选靶 + 瞄准 + TIP 判定」这一整块？缺什么？

（补充给受测者的约束：不得读 `research/` 下任何文件、不得联网；答案写入 `cleanroom_subject/A_14343_source_analysis.md`。）

## 评分基准（受测者不可见）

见 `A_02_verification_and_score.md` 的「标准答案清单」——共 12 条可核对事实（编译依赖 4 条、SDK 12 API 3 条、语义/边界 3 条、能力边界 2 条），每条都用javap/源码/官方 Tech Tip 核对。
