# 《数理炼气篇》首页影像与声音

- `horizon.webp` 和 `horizon-mobile.webp` 是为本页用 OpenAI 图像生成工具制作的同一幅概念图，分别按桌面和窄屏压缩。山脊、观察者和黑洞的相对尺度为艺术构图。第七卷 L6-16 讲解事件视界的物理意义。
- `aperture.webm` 是本次用程序绘制的独立流光层。12 秒循环，1024 × 576，24 fps，VP9，无声。倾斜椭圆上的粒子、极向弧线与尘埃通过滤色叠在底图上。它只表达运动方向，不用于读取轨道速度等物理量。暂停或解码失败保留同构图静帧，窄屏、省流和系统低动态下不主动请求影片。
- 月面与其余天体沿用仓库[原有素材](../sky/README.md)。实验选幕和八卷目录复用对应天体。第六幕的创生之柱取自 [Webb 近红外影像](https://science.nasa.gov/asset/webb/pillars-of-creation-nircam-image/)，署名 NASA、ESA、CSA、STScI，图像处理 Joseph DePasquale、Anton Koekemoer、Alyssa Pagan（STScI）。其余天体为概念画面。带中文字幕的[教学片《两座探测站》](../spacetime/media/README.md)独立播放。
- `aperture.ogg` 沿用本站程序合成的 24 秒循环曲，采用振荡器、滤波与包络，无外部采样。`aperture.m4a` 是同一曲目的 AAC 兼容版。点击配乐后浏览器按格式支持选择一个文件。离开首页、切后台或播放教学片时停止。
- `titles.woff2` 是 [Noto Serif CJK SC Regular](https://github.com/notofonts/noto-cjk) 的首页标题字形子集，见 [SIL OFL 1.1](../../docs/licenses/Noto-Serif-CJK.md)。未包含的文字使用系统宋体。替换标题时可通过 fontTools 的 pyftsubset 更新字形，并重建静态资源指纹。
