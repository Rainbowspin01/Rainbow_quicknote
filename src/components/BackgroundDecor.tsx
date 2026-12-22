interface BackgroundDecorProps {
  isDark: boolean;
}

/**
 * 浅色与深色模式统一的马卡龙粉彩瀑布彩虹弧线：
 * 保留浅色模式的曲线造型、六色粉彩与轻手绘描边；深色模式下适度柔化不透明度以融入夜空。
 */
function UnifiedRainbowArch({ isDark }: { isDark: boolean }) {
  return (
    <g opacity={isDark ? 0.62 : 0.72} fill="none" strokeLinecap="round">
      <path
        d="M446 392 C346 436, 304 568, 290 764"
        stroke="#F6B8B3"
        strokeWidth="15"
      />
      <path
        d="M454 404 C360 446, 318 574, 305 768"
        stroke="#FAD3A7"
        strokeWidth="14"
      />
      <path
        d="M462 416 C374 456, 332 580, 320 772"
        stroke="#F7EBA6"
        strokeWidth="14"
      />
      <path
        d="M470 428 C388 466, 346 586, 335 776"
        stroke="#BEE5C8"
        strokeWidth="14"
      />
      <path
        d="M478 440 C402 476, 360 592, 350 780"
        stroke="#B8DCFA"
        strokeWidth="14"
      />
      <path
        d="M486 452 C416 486, 374 598, 365 784"
        stroke="#D8C4F2"
        strokeWidth="15"
      />
      {/* 轻手绘描边质感 */}
      <path
        d="M440 386 C338 430, 296 566, 282 764"
        stroke={isDark ? '#A8B0CE' : '#C9B3A9'}
        strokeOpacity={isDark ? 0.34 : 0.4}
        strokeWidth="1.2"
      />
      <path
        d="M492 458 C422 492, 382 602, 373 784"
        stroke={isDark ? '#A8B0CE' : '#C9B3A9'}
        strokeOpacity={isDark ? 0.3 : 0.35}
        strokeWidth="1.2"
      />
    </g>
  );
}

/**
 * 固定在视口底层的轻量内联 SVG 卡通装饰层：
 * - 浅色模式：右侧粉彩马卡龙瀑布彩虹 + 暖白云朵 + 细碎星点
 * - 深色模式：统一浅色款粉彩瀑布彩虹 + 深蓝紫云朵 + 星座星光
 * 严格使用 fixed inset-0 pointer-events-none z-0，不拦截点击/滚动，不受软键盘挤压。
 */
export function BackgroundDecor({ isDark }: BackgroundDecorProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden"
    >
      <div className="relative mx-auto h-full w-full max-w-lg">
        {isDark ? (
          <svg
            viewBox="0 0 420 840"
            preserveAspectRatio="xMidYMax slice"
            className="h-full w-full"
          >
            <defs>
              <radialGradient id="nightGlow" cx="84%" cy="62%" r="52%">
                <stop offset="0%" stopColor="#6D78FF" stopOpacity="0.14" />
                <stop offset="55%" stopColor="#9A6DFF" stopOpacity="0.05" />
                <stop offset="100%" stopColor="#12131A" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="darkCloudA" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#2A2F4B" />
                <stop offset="100%" stopColor="#171A2B" />
              </linearGradient>
              <linearGradient id="darkCloudB" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#353B5E" />
                <stop offset="100%" stopColor="#1B1E31" />
              </linearGradient>
            </defs>

            <rect width="420" height="840" fill="url(#nightGlow)" />

            {/* 左侧与中部微弱星座线和星光 */}
            <g opacity="0.55">
              <path
                d="M242 406 L272 390 L296 398 L266 420 Z"
                fill="none"
                stroke="#A5B4FC"
                strokeOpacity="0.24"
                strokeWidth="0.9"
              />
              <circle cx="242" cy="406" r="2.2" fill="#E0E7FF" opacity="0.7" />
              <circle cx="272" cy="390" r="1.4" fill="#C7D2FE" opacity="0.65" />
              <circle cx="296" cy="398" r="1.6" fill="#E0E7FF" opacity="0.6" />
              <circle cx="266" cy="420" r="1.8" fill="#C7D2FE" opacity="0.65" />

              <path
                d="M54 548 L72 566 L86 562 L82 590"
                fill="none"
                stroke="#A5B4FC"
                strokeOpacity="0.22"
                strokeWidth="0.9"
              />
              <circle cx="54" cy="548" r="2" fill="#E0E7FF" opacity="0.65" />
              <circle cx="72" cy="566" r="1.4" fill="#C7D2FE" opacity="0.6" />
              <circle cx="86" cy="562" r="1.5" fill="#E0E7FF" opacity="0.55" />
              <circle cx="82" cy="590" r="1.3" fill="#C7D2FE" opacity="0.55" />

              {/* 零星微光星点 */}
              <path
                d="M316 112 L318 117 L323 119 L318 121 L316 126 L314 121 L309 119 L314 117 Z"
                fill="#C7D2FE"
                opacity="0.4"
              />
              <path
                d="M84 446 L85.5 450 L89.5 451.5 L85.5 453 L84 457 L82.5 453 L78.5 451.5 L82.5 450 Z"
                fill="#DDD6FE"
                opacity="0.35"
              />
              <circle cx="48" cy="408" r="1.1" fill="#E2E8F0" opacity="0.32" />
              <circle cx="144" cy="492" r="1.2" fill="#E2E8F0" opacity="0.28" />
              <circle cx="192" cy="584" r="1" fill="#C7D2FE" opacity="0.35" />
              <circle cx="222" cy="512" r="1.1" fill="#E2E8F0" opacity="0.26" />
              <circle cx="122" cy="642" r="1.3" fill="#E0E7FF" opacity="0.3" />
            </g>

            {/* 右侧统一款马卡龙粉彩瀑布彩虹 */}
            <UnifiedRainbowArch isDark />

            {/* 左侧与彩虹上方深蓝紫飘云 */}
            <path
              d="M-18 476 C-18 456, 2 444, 24 448 C34 434, 62 434, 72 452 C88 452, 98 464, 96 478 C94 490, 82 496, 66 496 L-18 496 Z"
              fill="url(#darkCloudA)"
              opacity="0.72"
            />
            <path
              d="M286 446 C278 446, 274 440, 277 434 C280 429, 286 429, 289 431 C293 422, 307 421, 313 429 C319 427, 326 432, 326 438 C326 443, 321 446, 315 446 Z"
              fill="url(#darkCloudA)"
              opacity="0.76"
            />

            {/* 底部汇入的深蓝紫夜空云海（位于输入栏后方） */}
            <g>
              <path
                d="M-24 764 C-10 730, 26 720, 50 738 C66 716, 108 716, 126 742 C148 730, 178 738, 190 760 C208 734, 246 726, 272 746 C294 720, 340 718, 364 742 C386 724, 422 728, 444 756 L444 850 L-24 850 Z"
                fill="url(#darkCloudB)"
                opacity="0.92"
              />
              <path
                d="M-16 792 C10 764, 52 762, 76 782 C100 760, 146 762, 166 788 C194 764, 238 764, 260 788 C288 762, 336 762, 362 786 C388 768, 418 772, 436 792 L436 850 L-16 850 Z"
                fill="#161929"
                opacity="0.94"
              />
              {/* 底部极细微星尘 */}
              <circle cx="152" cy="730" r="1.5" fill="#E0E7FF" opacity="0.55" />
              <circle cx="240" cy="712" r="1.8" fill="#FDE68A" opacity="0.45" />
              <circle cx="332" cy="708" r="1.5" fill="#C4B5FD" opacity="0.55" />
            </g>
          </svg>
        ) : (
          <svg
            viewBox="0 0 420 840"
            preserveAspectRatio="xMidYMax slice"
            className="h-full w-full"
          >
            <defs>
              <linearGradient id="lightCloudFill" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#F8EFEA" />
              </linearGradient>
            </defs>

            {/* 右侧低饱和马卡龙粉彩瀑布彩虹 */}
            <UnifiedRainbowArch isDark={false} />

            {/* 右上与左下轻柔小云朵 */}
            <g stroke="#CFC2B8" strokeWidth="1.3" strokeLinejoin="round">
              {/* 右侧彩虹上方小云 */}
              <path
                d="M294 446 C286 446, 282 440, 285 434 C288 429, 294 429, 297 431 C301 422, 315 421, 321 429 C327 427, 334 432, 334 438 C334 443, 329 446, 323 446 Z"
                fill="url(#lightCloudFill)"
                opacity="0.85"
              />
              {/* 左中边缘软云 */}
              <path
                d="M-12 630 C-12 612, 4 602, 18 606 C26 592, 48 594, 54 608 C66 608, 72 618, 69 628 C67 634, 60 638, 52 638 L-12 638 Z"
                fill="url(#lightCloudFill)"
                opacity="0.88"
              />
              {/* 左下小云 */}
              <path
                d="M84 720 C76 720, 72 713, 76 707 C79 702, 85 702, 88 704 C93 694, 108 693, 115 702 C122 700, 129 705, 129 712 C129 717, 124 720, 118 720 Z"
                fill="url(#lightCloudFill)"
                opacity="0.85"
              />
            </g>

            {/* 细碎粉彩星光与小圆点（避开左上阅读区） */}
            <g opacity="0.85">
              {/* 右上四角星 */}
              <path
                d="M366 382 L369 390 L377 393 L369 396 L366 404 L363 396 L355 393 L363 390 Z"
                fill="#F7DF9C"
                stroke="#C9AF88"
                strokeWidth="1"
              />
              {/* 彩虹旁小星 */}
              <path
                d="M302 478 L304 483 L309 485 L304 487 L302 492 L300 487 L295 485 L300 483 Z"
                fill="#F7DF9C"
                stroke="#C9AF88"
                strokeWidth="0.9"
              />
              {/* 左下四角星 */}
              <path
                d="M38 666 L41 674 L49 677 L41 680 L38 688 L35 680 L27 677 L35 674 Z"
                fill="#F9E3A6"
                stroke="#CCB28D"
                strokeWidth="1"
              />
              {/* 底部五角小星星 */}
              <path
                d="M236 702 L239 709 L246 710 L241 715 L242 722 L236 718 L230 722 L231 715 L226 710 L233 709 Z"
                fill="#FBE29D"
                stroke="#C8AD82"
                strokeWidth="1"
              />
              {/* 轻柔点缀色点 */}
              <circle cx="288" cy="512" r="2.2" fill="#F4B6B2" opacity="0.7" />
              <circle cx="258" cy="642" r="2.6" fill="#F5D993" opacity="0.75" />
              <circle cx="258" cy="686" r="4" fill="#BEE3E8" opacity="0.6" />
              <circle cx="158" cy="738" r="2.5" fill="#F5C0B8" opacity="0.65" />
              <circle cx="42" cy="742" r="3" fill="#F6DC96" opacity="0.65" />
              <circle cx="118" cy="754" r="2" fill="#C4DFD2" opacity="0.75" />
            </g>

            {/* 底部右侧汇入的蓬松暖白云朵（位于输入栏后方） */}
            <g stroke="#D4C2B8" strokeWidth="1.3" strokeLinejoin="round">
              <path
                d="M198 790 C200 764, 224 752, 244 762 C254 736, 290 732, 306 752 C322 738, 350 744, 358 762 C372 740, 404 740, 422 760 L436 760 L436 850 L188 850 Z"
                fill="url(#lightCloudFill)"
                opacity="0.94"
              />
              {/* 云朵旁小星星 */}
              <path
                d="M388 756 L390.5 761.5 L396.5 762 L392 766 L393.5 772 L388 769 L382.5 772 L384 766 L379.5 762 L385.5 761.5 Z"
                fill="#FCE39E"
                stroke="#C9AE84"
                strokeWidth="0.9"
              />
            </g>
          </svg>
        )}
      </div>
    </div>
  );
}
