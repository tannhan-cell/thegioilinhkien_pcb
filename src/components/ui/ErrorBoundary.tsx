import React from "react";
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main className="mx-auto max-w-lg px-5 py-24 text-center">
          <h1 className="text-2xl font-bold">Trang chưa tải được</h1>
          <p className="mt-4 text-sm leading-7 text-slate-500">
            Kết nối có thể bị gián đoạn hoặc website vừa cập nhật. Hãy tải lại
            để tiếp tục; giỏ hàng đã lưu vẫn ở trong trình duyệt.
          </p>
          <button
            className="btn-primary mt-7"
            onClick={() => location.reload()}
          >
            Tải lại trang
          </button>
        </main>
      );
    return this.props.children;
  }
}
