SKYBARD 1.6.0  ·  LIQUID GLASS 2.0
Bản tùy biến giao diện không chính thức cho Windows x64

MỞ ỨNG DỤNG
1. Thoát hẳn SkyBard nếu đang chạy. Nếu đã dùng SkyBard, nên sao lưu thư mục
   dữ liệu SkyBard trong %APPDATA% trước khi dùng thử.
2. Chọn Extract All để giải nén toàn bộ gói vào một thư mục riêng. Giữ nguyên
   các tệp bên cạnh SkyBard.exe, bao gồm resources và locales.
3. Mở SkyBard.exe trong thư mục vừa giải nén. Không cần cài Node hay npm.
   Bản gốc yêu cầu quyền quản trị. Bản tùy biến chưa ký số. Chỉ tiếp tục
   nếu bạn tin cậy nguồn. Không tắt tính năng bảo vệ của Windows.
4. Muốn thử mà chưa gửi phím vào game, chọn biểu tượng tai nghe (Nghe) ở
   thanh dưới. Nhấn + và chọn Thu-May.mid trong thư mục này, lưu sheet,
   chọn bài rồi nhấn Phát. Đây là đoạn MIDI thử gồm 32 nốt.
5. Khi muốn dùng chế độ Chơi, kiểm tra trò chơi và sơ đồ phím ở Cài đặt.
   Biểu tượng bàn phím có thể gửi phím vào cửa sổ đang nhận thao tác.
   Hãy kiểm tra quy định của trò chơi trước khi dùng tự động phát.

CHỈNH GIAO DIỆN
Chọn Liquid Glass ở cuối thanh bên hoặc hình cầu nếu cửa sổ hẹp.
Bấm Esc để đóng. Đặt lại khôi phục các lựa chọn kính, giữ chế độ Sáng/Tối.

• Nền Mây có ba tông màu. Kéo Độ khúc xạ để điều chỉnh viền kính.
  Mức 78% là mặc định. Tăng lên 90–100% nếu muốn viền nổi rõ hơn.
  Thanh Độ tương phản giúp chữ dễ đọc khi nền sáng.
• Windows 11 22H2 trở lên có thêm Mica và Acrylic khi hệ thống hỗ trợ.
  Mica hòa màu nền Windows. Acrylic cho bề mặt mờ. Độ trong thực tế
  phụ thuộc cài đặt Hiệu ứng trong suốt, hệ điều hành và phần cứng.
  Trong hai chế độ này, Windows xử lý nền. Cường độ kính điều chỉnh
  các chi tiết bên trong app. Chọn Mây để trở về ảnh nền có khúc xạ.
• Tự giảm khi dùng pin bật sẵn. Khi rút sạc, ứng dụng trở về nền Mây
  nhẹ. Khi cắm lại, hiệu ứng cũ được khôi phục. Có thể tắt tùy chọn
  này để dùng kính đầy đủ khi chạy pin. Chế độ nhẹ có ưu tiên cao hơn.
• Nếu không thấy Mica và Acrylic, kiểm tra phiên bản Windows, nguồn điện,
  Chế độ nhẹ và cài đặt hỗ trợ tiếp cận. Ứng dụng tôn trọng tùy chọn
  giảm trong suốt, tương phản cao và giảm chuyển động của hệ thống.

DỮ LIỆU VÀ QUAY LẠI
Gói này chạy từ thư mục giải nén. Phần mềm có thể dùng chung dữ liệu
người dùng với SkyBard đã cài. Không chạy hai bản cùng lúc. Để quay lại,
đóng bản tùy biến và mở lại bản gốc. Không xóa dữ liệu trong %APPDATA%.
Bản cập nhật chính thức có thể về giao diện gốc. Không chép app.asar này
đè lên một phiên bản khác. Các tính năng trực tuyến vẫn cần máy chủ gốc.

PHẠM VI VÀ KIỂM TRA
Phiên bản 2.0 là số phiên bản giao diện. SkyBard vẫn là 1.6.0.
Gói app.asar có thêm giao diện, tài nguyên, hai kênh cho vật liệu và
trạng thái pin ở main/preload. Giữ nguyên SkyBard.exe, xử lý nhạc, phím,
quyền truy cập bài, đăng nhập và các dịch vụ gốc. Không chụp màn hình.
Mã nguồn phần mod, ảnh nền và giấy phép nằm trong Cloud Glass.
Gói công khai của SkyBard cung cấp ứng dụng đã biên dịch.

Đã thử trên Linux bằng Chromium và Electron 45.7.0. Thử nhập và lưu MIDI,
gửi lệnh phát 32 nốt tới đầu nhận kiểm thử, cuộn thư viện 360 bài,
đổi giao diện và thu nhỏ cửa sổ. Đã mô phỏng API Windows và trạng thái
pin. Chưa kiểm tra trực tiếp trên Windows, chưa gửi phím vào game thật,
đăng nhập, mua sheet hay đồng bộ trực tuyến. Hiệu năng tùy từng máy.

NGUỒN
SkyBard Desktop của lekhanh2k5-dotcom
https://github.com/lekhanh2k5-dotcom/SkyBard-Releases/releases/tag/v1.6.0
SHA-256 của bộ cài gốc đã đối chiếu
5d0cd39af52e8b8855a331c2ff9de6b005c5dd74746deec32259ad4f6ee08616
SHA-256 của SkyBard.exe đã giải nén, giữ nguyên từ gói gốc
a14fc9d565840b6ed627f68af0c12fabad81fb8f984ca978e5c5940d700a0f3e

Liquid Glass 4.0.3 của Zaki Sheriff (MIT)
https://github.com/zakisheriff/Liquid-Glass/releases/tag/v4.0.3
liquid-glass-web-react 0.1.1 của Pallav Agarwal (MIT)
https://github.com/PallavAg/liquid-glass-web-react
https://www.electronjs.org/docs/latest/api/browser-window
https://www.electronjs.org/docs/latest/api/power-monitor
Inter Variable, bộ chữ cục bộ hỗ trợ tiếng Việt (SIL OFL 1.1)
Hình nền và đoạn MIDI thử được tạo riêng cho bản này.
