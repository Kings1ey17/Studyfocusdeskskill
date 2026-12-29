# 正面窗景与桌搭的制作

浏览器只加载图片、交互区域与时钟。主景和每一件物品使用 Blender 4.3 Cycles 渲染，材质与相机定义在 [render.py](./render.py)。场景使用米为单位。原有参考图只用于理解比例与材质。

## 从仓库根目录重建

需要 Python 3.11、Liberation Sans Bold，默认字体目录为 `/usr/share/fonts/truetype/liberation`。可通过 `FONT_DIR` 指向包含 `LiberationSans-Bold.ttf` 的目录。正式输出会写入 `public/studio`，快速试渲请指定 `STUDIO_OUT`。

```sh
python3.11 -m venv /tmp/studio-env
/tmp/studio-env/bin/python -m pip install 'numpy<2' 'bpy==4.3.0'
export VIEWS=alpine_morning,kyoto_rain,coastal_sunset,nordic_snow,sakura_lake

# 5 组 1920 × 1200 的空桌与窗框，另裁切笔记本屏幕和底座，共 15 张图
WIDTH=1920 SPP=6 /tmp/studio-env/bin/python tools/studio/render.py

# 在 1600 × 1000 投影上裁切 85 张透明物件图
WIDTH=1600 SPP=6 PROPS=all /tmp/studio-env/bin/python tools/studio/render.py

# 仅试渲左后方手机
STUDIO_OUT=/tmp/test-render SLOTS=rearLeft PROPS=phone VIEWS=nordic_snow WIDTH=960 SPP=3 /tmp/studio-env/bin/python tools/studio/render.py

# 导出含有可选物件集合的 Blender 源文件，外景取 VIEWS 第一项
STUDIO_BLEND=/tmp/Notebook.blend /tmp/studio-env/bin/python tools/studio/render.py
```

在 Blender 中打开源文件后，默认只显示房间与电脑。大纲视图中带位置名称的 17 个集合按渲染取样角度和物件分组，例如 `rearLeft - lamp`。勾选即可显示。这些取样角度不限制网页中的摆放位置。灯有亮和灭两种集合。按数字键盘 0 进入相机，F12 渲染。窗景和木纹已打包，屏幕上的动态内容由网页提供。

## 光线依据

五张项目原图都是 1344 × 756。原图亮度按 8 位 sRGB 通道加权计算，取 0.2126 R + 0.7152 G + 0.0722 B 的全图平均值。最亮 10% 像素取平均 RGB。它们用作布光依据，无法直接确定真实曝光或色温。

| 窗景 | 原图亮度 | 亮部 RGB | 取景和光线 |
| --- | ---: | --- | --- |
| alpine_morning | 128 | 244/229/210 | 雾带位于暗林与暖山脊之间，取左后方日光。保留机身左缘和左桌角的柔亮反射。 |
| kyoto_rain | 75 | 156/162/132 | 树冠遮光，左侧石灯与湿叶形成层次。扩大光源，降低直射强度，让键帽阴影略偏绿。 |
| coastal_sunset | 139 | 245/214/179 | 海面亮区在右方。右后低角度暖光投向左前，金属高光集中到右侧。 |
| nordic_snow | 106 | 164/172/201 | 蓝紫暮光，积雪没有明显硬影。使用冷色大窗光和微弱直射。 |
| sakura_lake | 146 | 231/231/232 | 花枝集中在上沿，湖面明亮。宽面光轻微偏粉，保留键帽的中性白。 |

下表是分层 WebP 的平均 RGB。以各自图层左上角为原点，左桌面、右桌面取 room 图的 `180x64+96+816`、`180x64+1640+816`，触控板取 base 图的 `176x44+412+152`，用 ImageMagick 的 `-crop` 后接 `-scale 1x1!` 复测。

| 外景 | 左桌面 | 右桌面 | 触控板 |
| --- | --- | --- | --- |
| 山湖 | 207/183/164 | 125/68/32 | 166/156/146 |
| 竹庭 | 142/125/101 | 86/52/26 | 144/145/133 |
| 海岸 | 122/61/32 | 252/238/222 | 163/130/109 |
| 雪林 | 118/115/133 | 68/45/45 | 120/124/137 |
| 樱湖 | 192/168/162 | 119/68/50 | 166/153/151 |

## 投影与合成边界

- 36 mm 移轴相机正对铰链，镜头高 330 mm，屏幕后倾 6°。以画面宽高归一化的投影为 `u = 0.5 + x / (y + 0.985)` 和 `v = 0.15 + 1.6 × (0.33 - z) / (y + 0.985)`。CSS 透视距离等于画幅宽度，原点位于 50% 和 15%。调整几何后同步修改 [studio.css](../../src/features/desk/studio.css)。
- 木纹取自 `public/desks/desk_walnut.jpg`。窗景通过仅参与反射的平面影响材料，同时配置窗光、补光和直射光。换景保留材料本身的粗糙度与金属性。物件按相同灯光独立渲染，桌面不写入物件图的 Alpha。几何透视、物体自身遮挡、键帽细节、机身反射和主景投影在 Blender 中完成。
- 空桌、屏幕和底座分别为 room、lid 和 base 三个图层。屏幕围绕光心缩放，底座和外置键盘沿桌面做透视变换。其他物件按位置选择取样角度并调整投影尺寸，角度间切换可能有轻微跳变。参见 [studioProjection.ts](../../src/features/desk/studioProjection.ts)。
- 桌面按 30 毫米见方划分，网格边线与落点共用上述相机。前景按占地中心的深度由远到近绘制，触控区域和时钟与各自设备同层。接触阴影、方向性软影和氛围灯光晕用 CSS 近似。移动时不重新计算光线反弹或镜面反射。摆放和旧存档迁移规则在 [studio.ts](../../src/types/studio.ts)。
- 窗景、主景和当前物件一起解码，再淡出旧的组合。自定义图片在本机缩采样到 8 × 8，按色彩和亮度选择一套预设灯光，反射使用该预设的图片。
