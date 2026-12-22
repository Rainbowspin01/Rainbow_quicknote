interface PeekingCatProps {
  isDark: boolean;
}

/**
 * 第一条卡片（记事页 / 消费页）右上角的极简探头小猫角标（轻量内联 SVG）：
 * - 浅色模式：保持原样
 * - 深色模式：随夜色微调明暗色调，并在脑袋上戴一顶白色卡通睡帽
 * 使用 pointer-events-none 确保完全不干扰卡片点击与操作。
 */
export function PeekingCat({ isDark }: PeekingCatProps) {
  const furColor = isDark ? '#DFE3F0' : '#FFFDF8';
  const strokeColor = isDark ? '#32374D' : '#6A5347';
  const stripeColor = isDark ? '#9DA4BC' : '#CAB5A7';
  const blushColor = isDark ? '#DF9EAD' : '#F6B5B5';
  const earInnerColor = isDark ? '#DDA4B4' : '#F6C5C5';
  const eyeColor = isDark ? '#25293B' : '#4E3B33';
  const mouthFill = isDark ? '#E58A9C' : '#EF9A9A';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-[33px] right-2.5 z-20 h-[44px] w-[66px] select-none"
      style={{
        filter: isDark ? 'drop-shadow(0 2px 8px rgba(180, 192, 255, 0.22))' : 'none',
      }}
    >
      <svg viewBox="0 0 88 60" className="h-full w-full overflow-visible">
        {/* 右侧翘起的小尾巴 */}
        <path
          d="M68 46 C78 46, 84 37, 81 30 C79 26, 74 27, 74 31 C74 35, 71 39, 65 40"
          fill={furColor}
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M78 36 C77 35, 76 34, 75 34"
          stroke={stripeColor}
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* 小猫耳朵 */}
        <path
          d="M21 25 L19 9 C19 6.5, 22 5.5, 24 7 L34 16 Z"
          fill={furColor}
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M23 20 L22.5 11.5 L29.5 17 Z" fill={earInnerColor} />

        <path
          d="M61 25 L63 9 C63 6.5, 60 5.5, 58 7 L48 16 Z"
          fill={furColor}
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path d="M59 20 L59.5 11.5 L52.5 17 Z" fill={earInnerColor} />

        {/* 圆润头部 */}
        <path
          d="M17 34 C17 20, 27 14, 41 14 C55 14, 65 20, 65 34 C65 43, 57 47, 41 47 C25 47, 17 43, 17 34 Z"
          fill={furColor}
          stroke={strokeColor}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* 额头三条小虎斑 */}
        <path
          d="M36 15.5 L36.5 21.5 M41 14.8 L41 22 M46 15.5 L45.5 21.5"
          stroke={stripeColor}
          strokeWidth="2.3"
          strokeLinecap="round"
        />

        {/* 深色模式专属：脑袋上的白色卡通睡帽（浅色模式保持原样） */}
        {isDark && (
          <g>
            {/* 垂向左上方的小睡帽主体 */}
            <path
              d="M54 14.5 C53.5 1.5, 44.5 -6.5, 32.5 -5.5 C24 -4.8, 19 -0.8, 16 2.5 C20.8 3.2, 24.5 6.2, 26.8 14.5 Z"
              fill="#FFFFFF"
              stroke={strokeColor}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            {/* 帽身柔和布料阴影与褶皱 */}
            <path
              d="M44.5 -2.2 C50.5 0.5, 52.8 6.5, 52.8 13 L45 13 C45.8 7.5, 45.8 2, 44.5 -2.2 Z"
              fill="#E5EBF8"
            />
            <path
              d="M30.5 5.5 C34.5 2.5, 40 2.5, 44 5.2"
              fill="none"
              stroke="#C9D3EC"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* 蓬松云朵感白色帽檐 */}
            <path
              d="M25 16.2 C24.2 12.2, 29 10.4, 34 11.2 C38 9.7, 44 9.7, 48 11.2 C53 10.4, 57.8 12.2, 57 16.2 C56 18.6, 51 18.2, 47 17.4 C43 18.2, 39 18.2, 35 17.4 C31 18.2, 26 18.6, 25 16.2 Z"
              fill="#FFFFFF"
              stroke={strokeColor}
              strokeWidth="2.1"
              strokeLinejoin="round"
            />
            {/* 帽檐底部柔和投影线 */}
            <path
              d="M28 15.8 C34 16.8, 48 16.8, 54 15.8"
              fill="none"
              stroke="#E2E8F6"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            {/* 睡帽顶端垂落的白色圆毛球 */}
            <circle
              cx="14.2"
              cy="1.8"
              r="4.4"
              fill="#FFFFFF"
              stroke={strokeColor}
              strokeWidth="2"
            />
            <path
              d="M12.2 4 C13.8 5, 16 4.4, 17 2.8"
              fill="none"
              stroke="#DDE4F5"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* 左右两撇小胡须 */}
        <path
          d="M11 33 L18 34 M12 38 L18.5 37.5 M71 33 L64 34 M70 38 L63.5 37.5"
          stroke={strokeColor}
          strokeWidth="1.7"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* 圆溜溜眼睛 + 高光点 */}
        <circle cx="31.5" cy="31" r="2.7" fill={eyeColor} />
        <circle cx="30.6" cy="30.1" r="0.9" fill="#FFFFFF" />

        <circle cx="50.5" cy="31" r="2.7" fill={eyeColor} />
        <circle cx="49.6" cy="30.1" r="0.9" fill="#FFFFFF" />

        {/* 腮红 */}
        <ellipse cx="24.5" cy="35.5" rx="3.4" ry="2" fill={blushColor} opacity="0.72" />
        <ellipse cx="57.5" cy="35.5" rx="3.4" ry="2" fill={blushColor} opacity="0.72" />

        {/* 开心小猫嘴 */}
        <path
          d="M38 35 C38.5 38, 40.2 38, 41 36.2 C41.8 38, 43.5 38, 44 35"
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M39.3 37.3 C39.6 40.8, 42.4 40.8, 42.7 37.3 Z"
          fill={mouthFill}
          stroke={strokeColor}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* 搭在卡片顶边上的两只圆小爪爪 */}
        <ellipse
          cx="25"
          cy="47"
          rx="6.2"
          ry="4.6"
          fill={furColor}
          stroke={strokeColor}
          strokeWidth="2.2"
        />
        <ellipse
          cx="57"
          cy="47"
          rx="6.2"
          ry="4.6"
          fill={furColor}
          stroke={strokeColor}
          strokeWidth="2.2"
        />
      </svg>
    </div>
  );
}
