# Landau V5｜L5-01 短片：光何时被看见？

同一台理想观测装置贯穿三幕。镜头从黑洞吸积盘推近，经冷光中子星，最后进入创生之柱的气体云。上方是不同的深空景别，下方是独立的**同一惯性参考系、静止发射源与探测点、理想平直真空**模型；黑洞、中子星、气体和尘埃均不参与传播计算。

| 电影时间 | 模型时间 | 事件 |
|---|---:|---|
| 00:02.000 | 0.00 s | 原点发出光脉冲 |
| 00:06.000 | 1.00 s | 距源 1 光秒的 A 首次收到；B 还在等待 |
| 00:10.000 | 2.00 s | 距源 2 光秒的 B 首次收到 |

16:9，1280×720，24 fps，360 帧，15 秒，无需音频。请以完整画框播放，不要裁掉字幕、实验刻度或署名。中文 VTT 与片内时间同步。

## 重建

安装 Python、NumPy、Pillow、系统简体中文字体和带 libvpx 的 FFmpeg。在根目录运行：

```sh
python v5/spacetime/media/render-retarded-light.py \
  --plates v5/sky --jwst --out v5/spacetime/media
```

`--plates` 指向有黑洞、中子星和创生之柱源图的目录。脚本接受首页 horizon.webp、neutron.webp、pillars.webp 或输入 PNG（black-hole.png、neutron.png、pillars-original.png）。发版片使用三张同源原始图；直接使用竖版 Webb 原图时为宽屏取景裁切，不拉伸。首页优化图可重建同一分镜和模型，但因裁切、压缩不同，不保证输出字节相同。若要完全程序生成的备选版本，省略 `--plates` 和 `--jwst`。 素材已经内嵌于成片，播放不需要外网。

## 素材与署名

- 黑洞和中子星：Landau 原创生成概念图，非望远镜照片。课程模型、镜头、字幕、图层、排版和程序绘制：Landau V5。
- 创生之柱：[Webb NIRCam｜NASA Science](https://science.nasa.gov/asset/webb/pillars-of-creation-nircam-image/)。影像：NASA、ESA、CSA、STScI；影像处理：Joseph DePasquale、Anton Koekemoer、Alyssa Pagan（STScI）。本片仅为宽屏取景与转场裁切，没有把背景当作模型的数值证据，也不主张将第三方素材改作项目自有资产。
