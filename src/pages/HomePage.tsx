import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Cpu,
  Layers,
  Wrench,
  Truck,
  Headphones,
  PackageCheck,
  ChevronRight,
  Zap,
  CircuitBoard,
} from "lucide-react";
import { useStore } from "../context/StoreContext";
import { ProductCard } from "../components/shop/ProductCard";
export const HomePage: React.FC<{ onOpenLookup: () => void }> = ({
  onOpenLookup,
}) => {
  const { products, categories, settings, loading } = useStore();
  return (
    <div className="site-container space-y-14 pb-16 pt-6">
      {settings.showAnnouncement && settings.announcementText && (
        <div className="flex items-start gap-2 text-xs leading-relaxed text-slate-500">
          <Zap size={15} className="shrink-0 text-blue-600" />
          <span>{settings.announcementText}</span>
        </div>
      )}
      <section className="hero-panel relative isolate grid overflow-hidden rounded-[28px] bg-[#0b1730] text-white lg:grid-cols-[1.1fr_1fr]">
        <div className="relative z-10 px-7 py-12 sm:p-12 lg:p-14">
          <span className="eyebrow text-blue-300">
            <span className="mr-2 inline-block h-1.5 w-1.5 rounded-full bg-blue-400" />
            CÙNG BẠN HIỆN THỰC HÓA Ý TƯỞNG
          </span>
          <h1 className="mt-6 text-[38px] font-bold leading-[1.2] tracking-tight sm:text-5xl lg:text-[52px]">
            Từ ý tưởng
            <br />
            đến <span className="text-[#80b7ff]">bo mạch</span>
            <br />
            thực tế.
          </h1>
          <p className="mt-6 max-w-md text-sm leading-7 text-slate-400">
            Tìm đúng linh kiện. Đặt mạch in theo yêu cầu.
            <br className="hidden sm:block" /> Một điểm đến cho hành trình sáng
            tạo của bạn.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/products" className="btn-primary">
              Khám phá linh kiện
              <ArrowRight size={17} />
            </Link>
            <Link
              to="/pcb-quote"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-5 py-3.5 text-sm font-semibold hover:bg-white/10"
            >
              Đặt gia công PCB
              <ArrowUpRight size={17} />
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-slate-400">
            <span className="flex items-center gap-2">
              <PackageCheck size={15} className="text-blue-300" />
              Từ linh kiện đến thành phẩm
            </span>
            <span className="flex items-center gap-2">
              <Truck size={15} className="text-blue-300" />
              Giao hàng toàn quốc
            </span>
          </div>
        </div>
        <div
          className="relative hidden min-h-[460px] items-center justify-center lg:flex"
          aria-hidden="true"
        >
          <div className="hero-orbit" />
          <svg
            viewBox="0 0 520 430"
            className="relative w-full max-w-[560px] p-6"
          >
            <defs>
              <linearGradient id="board" x1="0" x2="1" y1="0" y2="1">
                <stop stopColor="#234a69" />
                <stop offset="1" stopColor="#102c44" />
              </linearGradient>
              <filter id="shadow">
                <feDropShadow
                  dx="0"
                  dy="22"
                  stdDeviation="18"
                  floodOpacity=".4"
                />
              </filter>
              <pattern
                id="dots"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="1" cy="1" r="1" fill="#709bb9" opacity=".18" />
              </pattern>
            </defs>
            <rect width="520" height="430" fill="url(#dots)" />
            <g
              transform="translate(55,35) rotate(-13 205 180)"
              filter="url(#shadow)"
            >
              <rect
                x="16"
                y="26"
                width="380"
                height="320"
                rx="25"
                fill="#061d31"
                stroke="#477491"
              />
              <rect
                x="16"
                y="16"
                width="380"
                height="320"
                rx="25"
                fill="url(#board)"
                stroke="#6b9bb3"
                strokeWidth="2"
              />
              {[35, 375].flatMap((x) =>
                [36, 316].map((y) => (
                  <circle
                    key={x + "-" + y}
                    cx={x}
                    cy={y}
                    r="7"
                    fill="#0b1730"
                    stroke="#7aafbd"
                    strokeWidth="3"
                  />
                )),
              )}
              <g stroke="#568e9d" strokeWidth="2" fill="none" opacity=".8">
                <path d="M40 90H120V135H155M40 115H105V150H155M40 140H85V175H155M40 250H100V210H155M40 275H120V225H155M245 135H285V85H360M245 155H305V110H360M245 200H290V275H360M245 220H270V300H360M170 115V70H220V45M190 115V90H245V45M210 245V290H185V320M230 245V310H250V320" />
              </g>
              <rect
                x="145"
                y="110"
                width="110"
                height="140"
                rx="5"
                fill="#111d2c"
                stroke="#54717c"
                strokeWidth="2"
              />
              <rect
                x="158"
                y="124"
                width="84"
                height="112"
                rx="3"
                fill="#1a2c3c"
                stroke="#40576a"
              />
              <text
                x="200"
                y="170"
                textAnchor="middle"
                fill="#a9c8d9"
                fontSize="14"
                fontFamily="monospace"
              >
                TGLK
              </text>
              <text
                x="200"
                y="188"
                textAnchor="middle"
                fill="#5f879e"
                fontSize="8"
                fontFamily="monospace"
              >
                DESIGNED TO CREATE
              </text>
              <circle cx="168" cy="135" r="3" fill="#6e8c9b" />
              {Array.from({ length: 10 }, (_, i) => (
                <g key={i} fill="#a5b2b2">
                  <rect x="132" y={120 + i * 12} width="13" height="5" rx="1" />
                  <rect x="255" y={120 + i * 12} width="13" height="5" rx="1" />
                </g>
              ))}
              {Array.from({ length: 12 }, (_, i) => (
                <g key={i}>
                  <rect
                    x={60 + i * 24}
                    y="40"
                    width="12"
                    height="21"
                    rx="2"
                    fill="#091725"
                    stroke="#63888c"
                  />
                  <circle cx={66 + i * 24} cy="50" r="3" fill="#d8b47d" />
                </g>
              ))}
              {[80, 115, 290, 325].map((x, i) => (
                <g key={x}>
                  <rect
                    x={x}
                    y={i < 2 ? 175 : 165}
                    width="22"
                    height="35"
                    rx="3"
                    fill="#0e1c2a"
                    stroke="#6c8a93"
                  />
                  <rect
                    x={x + 2}
                    y={i < 2 ? 173 : 163}
                    width="18"
                    height="6"
                    fill="#b7ad93"
                  />
                </g>
              ))}
              <text
                x="45"
                y="307"
                fill="#85b5be"
                fontSize="9"
                fontFamily="monospace"
                letterSpacing="2"
              >
                IDEA → PROTOTYPE → PRODUCT
              </text>
              <circle cx="350" cy="245" r="5" fill="#59dab7" />
              <circle cx="350" cy="245" r="10" fill="#59dab7" opacity=".14" />
            </g>
          </svg>
          <div className="absolute bottom-10 right-8 rounded-2xl border border-white/10 bg-white/[.06] px-5 py-4 backdrop-blur-md">
            <p className="text-[10px] tracking-[.15em] text-blue-300">
              YOUR NEXT PROJECT
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm font-semibold">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Bắt đầu từ đây.
            </p>
          </div>
        </div>
      </section>
      <div className="grid grid-cols-1 gap-5 border-b border-slate-200 pb-9 sm:grid-cols-3">
        {[
          [Truck, "Giao hàng toàn quốc", "Đóng gói cẩn thận, giao đến tận tay"],
          [
            CircuitBoard,
            "PCB & PCBA theo yêu cầu",
            "Từ mẫu thử đến sản xuất hàng loạt",
          ],
          [
            Headphones,
            "Đồng hành cùng dự án",
            "Hỗ trợ lựa chọn linh kiện và kỹ thuật",
          ],
        ].map(([Icon, title, desc]: any) => (
          <div key={title} className="flex items-center gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-blue-600">
              <Icon size={22} strokeWidth={1.6} />
            </span>
            <div>
              <h3 className="text-sm font-semibold">{title}</h3>
              <p className="mt-1 text-xs text-slate-500">{desc}</p>
            </div>
          </div>
        ))}
      </div>
      <section>
        <div className="section-heading">
          <div>
            <span className="eyebrow text-blue-600">TÌM ĐÚNG THỨ BẠN CẦN</span>
            <h2>Khám phá danh mục</h2>
          </div>
          <Link to="/products">
            Tất cả danh mục
            <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {categories.slice(0, 6).map((cat, i) => (
            <Link
              key={cat.id}
              to={"/products?category=" + cat.slug}
              className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-blue-300 hover:shadow-md"
            >
              <span className="mb-5 inline-flex rounded-xl bg-slate-50 p-3 text-blue-600">
                {i % 3 === 0 ? (
                  <Cpu size={23} />
                ) : i % 3 === 1 ? (
                  <Layers size={23} />
                ) : (
                  <Zap size={23} />
                )}
              </span>
              <h3 className="text-xs font-semibold leading-5">{cat.name}</h3>
              <p className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                {products.filter((p) => p.categorySlug === cat.slug).length} sản
                phẩm
                <ChevronRight size={14} />
              </p>
            </Link>
          ))}
        </div>
      </section>
      <section>
        <div className="section-heading">
          <div>
            <span className="eyebrow text-blue-600">
              SẴN SÀNG CHO DỰ ÁN MỚI
            </span>
            <h2>Linh kiện nổi bật</h2>
          </div>
          <Link to="/products">
            Xem tất cả
            <ArrowRight size={17} />
          </Link>
        </div>
        {loading ? (
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-2xl bg-slate-200"
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {[
              ...products.filter((p) => p.isFeatured),
              ...products.filter((p) => !p.isFeatured),
            ]
              .slice(0, 8)
              .map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
          </div>
        )}
        {!loading && !products.length && (
          <p className="rounded-2xl border bg-white p-10 text-center text-sm text-slate-500">
            Cửa hàng đang cập nhật sản phẩm. Vui lòng quay lại sau.
          </p>
        )}
      </section>
      <section className="grid gap-6 rounded-3xl border border-blue-100 bg-[#edf3fc] p-7 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
        <div>
          <span className="eyebrow text-blue-600">
            TỪ THIẾT KẾ ĐẾN SẢN XUẤT
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
            Bo mạch của bạn. Chuyên môn của chúng tôi.
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-7 text-slate-500">
            Cấu hình PCB, tải file Gerber và xem mô hình 3D ngay trên trình
            duyệt. Gửi yêu cầu để nhận báo giá phù hợp với dự án.
          </p>
          <button
            onClick={onOpenLookup}
            className="mt-4 text-xs font-semibold text-blue-600 underline underline-offset-4"
          >
            Đã đặt hàng? Tra cứu tiến độ
          </button>
        </div>
        <div className="flex flex-wrap gap-3 lg:flex-col">
          <Link to="/pcb-quote" className="btn-primary">
            <Layers size={18} />
            Báo giá PCB
            <ArrowUpRight size={17} />
          </Link>
          <Link to="/pcb-assembly" className="btn-secondary">
            <Wrench size={18} />
            Lắp ráp PCBA
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>
    </div>
  );
};
