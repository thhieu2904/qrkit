/* Danh mục có sẵn: 18 thủ tục trên Cổng Dịch vụ công. App mở lần đầu là có ngay danh mục này. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QRDefaults = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // [tiêu đề, formalityId, formalityCaseId]
  var ROWS = [
    ['Chứng thực bản sao', '019d2bfd-8e22-77ef-819f-e49460350904', '019d2e45-9f74-7708-b183-4a33c75cddf8'],
    ['Trích lục hộ tịch', '019d2bfd-867c-72db-b6a7-dcbd8c763807', '019d62ec-f5f3-7429-afd0-1d8765b43722'],
    ['Thủ tục ĐK kết hôn', '019d2bfd-3fac-7489-b53b-a15eb239a6fe', '019d4346-42c5-71a1-9328-f59faac00421'],
    ['Xác nhận hôn nhân', '019d2bfd-6eb3-7019-bf3f-fc58c9ee44b9', '019db0ca-2db5-749f-8967-9cd8d16b1b80'],
    ['Đăng ký khai sinh', '019d2bfd-3fe0-70ac-b9d6-5e9e20d6eef7', '019dd20f-6f0d-72cd-9eca-fbc9d34053a6'],
    ['Đăng ký khai tử', '019d2bfd-3fac-7489-b53b-9c6c958f2da4', '019d6642-b82d-75cb-b429-16055891d02c'],
    ['Đăng ký kinh doanh', '019d2bfb-d76d-737f-81b9-69258b07240b', '019d2d41-c455-77e6-b794-851978dd6f26'],
    ['Chứng thực chữ ký', '019d2bfd-8e2e-7359-b42f-d5dc8d74741b', '019e765b-3568-746a-baed-ccf7b0ed2ceb'],
    ['Cải chính thông tin', '019d2bfd-671e-714b-8fd6-8230c82f7867', '019d46b2-6869-701e-bdec-de093fe3ed41'],
    ['Làm lại khai sinh', '019d2bfd-6eac-7598-b88b-15f8a61b366a', '019db0c8-fec4-736c-bc7f-8c1c8200dd9b'],
    ['Đính chính giấy đất', '019d2bfa-76cb-741b-996e-33d1ef50be50', '019db442-12f1-725c-8fc2-925499bf4817'],
    ['Đăng ký lại kết hôn', '019d2bfd-6711-733d-b674-f82cb6606242', '019db0b0-bfb7-708a-bb44-bba0f0ae7b4c'],
    ['Kết hôn nước ngoài', '019d2bfd-8e13-728a-a0cd-635811d8432e', '019db0ab-eb69-72ad-90e9-b06582975b20'],
    ['Chấm dứt kinh doanh', '019d2bfb-d748-72d1-848f-3607bc86e647', '019d2d40-813b-75e0-b8e7-68c3707257c0'],
    ['Thay đổi kinh doanh', '019d2bfc-d9ca-768c-a8f4-cc0dff5f41ed', '019d2d41-218b-75ca-a39f-8948df4f68a0'],
    ['Đăng ký đất đai', '019d2bfa-8678-770b-8917-1872078767cd', '019db5d6-20e7-734e-931f-cef4ff956f81'],
    ['Chứng thực hợp đồng', '019d2bfd-8e59-72ab-ae1a-a2985865d253', '019db071-5310-75d8-a000-cb908a01be02'],
    ['Chứng thực di sản', '019d2bfd-9daf-70da-8f48-223498332346', '019e8cd2-ea69-723e-826c-ce7b795e5dda']
  ];

  return ROWS.map(function (r, i) {
    return {
      id: 'md-' + (i + 1),
      title: r[0],
      type: 'link',
      link: 'https://dichvucong.gov.vn/tim-kiem-thu-tuc-hanh-chinh?formalityId=' + r[1] + '&formalityCaseId=' + r[2],
      show: true
    };
  });
}));
