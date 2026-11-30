package com.example.timedisplay;

import android.content.res.Resources;
import android.util.TypedValue;
import android.widget.TextView;

/**
 * 全项目字号统一入口。
 *
 * 字号阶梯定义在 res/values/dimens.xml 的 fs_* 系列，XML 布局直接引用；
 * Java 侧动态创建的 TextView / 需要数值的自动缩放场景，一律通过本类读取，
 * 不再硬编码 sp 数字，避免同一档字号在多处出现不同取值。
 *
 * 注意：Canvas 绘制用的 Paint.setTextSize() 参数是像素（px），且多数按控件
 * 尺寸比例计算，属于绘制逻辑而非排版字号，不走本类，保持不变。
 */
public final class TextSizes {

    private TextSizes() {}

    /** 把某个 fs_* 档位应用到 TextView（以像素精确设置，避免 sp 二次换算误差）。 */
    public static void apply(TextView tv, int dimenResId) {
        if (tv == null) return;
        tv.setTextSize(TypedValue.COMPLEX_UNIT_PX,
                tv.getResources().getDimensionPixelSize(dimenResId));
    }

    /** 返回某个 fs_* 档位对应的 sp 数值，用于需要数值区间的 API（如自动缩放字号）。 */
    public static int sp(Resources res, int dimenResId) {
        return Math.round(res.getDimension(dimenResId)
                / res.getDisplayMetrics().scaledDensity);
    }
}
