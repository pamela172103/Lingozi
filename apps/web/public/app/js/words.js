// Kho từ dùng chung. Mỗi nhóm: [tên hiển thị, gợi ý tiếng Việt, cấp độ, "từ:nghĩa|..."]
// Muốn thêm từ/nhóm: chỉ sửa file này. Trong một level, một từ không được hợp với hai nhóm.
const RAW = {
  fruits: ['Fruits', 'trái cây', 'A1', 'apple:quả táo|banana:quả chuối|grape:quả nho|lemon:chanh vàng|mango:quả xoài|peach:quả đào|pineapple:quả dứa|strawberry:dâu tây|watermelon:dưa hấu|pear:quả lê'],
  animals: ['Animals', 'động vật', 'A1', 'tiger:con hổ|elephant:con voi|monkey:con khỉ|lion:sư tử|bear:con gấu|rabbit:con thỏ|horse:con ngựa|giraffe:hươu cao cổ'],
  colors: ['Colors', 'màu sắc', 'A1', 'red:màu đỏ|blue:xanh dương|green:xanh lá|yellow:màu vàng|purple:màu tím|brown:màu nâu|black:màu đen|white:màu trắng|pink:màu hồng'],
  family: ['Family', 'gia đình', 'A1', 'mother:mẹ|father:bố|sister:chị/em gái|brother:anh/em trai|uncle:chú, bác, cậu|aunt:cô, dì, bác gái|cousin:anh chị em họ|nephew:cháu trai (con của anh chị em)'],
  body: ['Body', 'cơ thể', 'A1', 'head:đầu|hand:bàn tay|foot:bàn chân|nose:mũi|ear:tai|knee:đầu gối|shoulder:vai|finger:ngón tay|elbow:khuỷu tay'],
  clothes: ['Clothes', 'quần áo', 'A1', 'shirt:áo sơ mi|dress:váy liền|shoes:đôi giày|hat:cái mũ|socks:đôi tất|jacket:áo khoác|skirt:chân váy|gloves:găng tay|scarf:khăn quàng'],
  kitchen: ['Kitchen things', 'đồ nhà bếp', 'A1', 'spoon:cái thìa|fork:cái nĩa|knife:con dao|plate:cái đĩa|bowl:cái bát|cup:cái tách|pan:cái chảo|kettle:ấm đun nước'],
  weather: ['Weather', 'thời tiết', 'A1', 'sunny:có nắng|rainy:có mưa|cloudy:nhiều mây|windy:có gió|snowy:có tuyết|stormy:có bão|foggy:có sương mù'],
  jobs: ['Jobs', 'nghề nghiệp', 'A1', 'doctor:bác sĩ|teacher:giáo viên|farmer:nông dân|nurse:y tá|chef:đầu bếp|pilot:phi công|lawyer:luật sư|engineer:kỹ sư|firefighter:lính cứu hỏa'],
  transport: ['Transport', 'phương tiện', 'A1', 'car:ô tô|bus:xe buýt|train:tàu hỏa|plane:máy bay|bicycle:xe đạp|boat:thuyền|truck:xe tải|motorbike:xe máy'],
  school: ['School things', 'đồ dùng học tập', 'A1', 'pencil:bút chì|ruler:thước kẻ|eraser:cục tẩy|notebook:quyển vở|backpack:ba lô|textbook:sách giáo khoa|blackboard:bảng đen|crayon:bút sáp màu'],
  vegetables: ['Vegetables', 'rau củ', 'A1', 'carrot:cà rốt|potato:khoai tây|onion:hành tây|cabbage:bắp cải|cucumber:dưa chuột|garlic:tỏi|broccoli:súp lơ xanh|spinach:rau chân vịt|lettuce:xà lách'],
  furniture: ['Furniture', 'nội thất', 'A1', 'sofa:ghế sô pha|chair:cái ghế|table:cái bàn|bed:cái giường|wardrobe:tủ quần áo|bookshelf:giá sách|armchair:ghế bành|stool:ghế đẩu'],
  drinks: ['Drinks', 'đồ uống', 'A1', 'water:nước|milk:sữa|coffee:cà phê|tea:trà|juice:nước ép|beer:bia|lemonade:nước chanh|wine:rượu vang'],
  sports: ['Sports', 'thể thao', 'A1', 'football:bóng đá|tennis:quần vợt|basketball:bóng rổ|boxing:quyền Anh|volleyball:bóng chuyền|badminton:cầu lông|golf:gôn|karate:võ ka-ra-tê'],
  sea: ['Sea animals', 'động vật biển', 'A2', 'shark:cá mập|whale:cá voi|dolphin:cá heo|octopus:bạch tuộc|crab:con cua|shrimp:con tôm|jellyfish:con sứa|seal:hải cẩu'],
  insects: ['Insects', 'côn trùng', 'A2', 'ant:con kiến|bee:con ong|butterfly:con bướm|mosquito:con muỗi|cockroach:con gián|dragonfly:chuồn chuồn|beetle:bọ cánh cứng|ladybug:bọ rùa'],
  nature: ['Nature', 'thiên nhiên', 'A2', 'mountain:ngọn núi|river:dòng sông|forest:khu rừng|beach:bãi biển|desert:sa mạc|island:hòn đảo|lake:cái hồ|waterfall:thác nước|valley:thung lũng'],
  town: ['Places in town', 'nơi trong thành phố', 'A2', 'bank:ngân hàng|hospital:bệnh viện|library:thư viện|museum:bảo tàng|airport:sân bay|pharmacy:hiệu thuốc|bakery:tiệm bánh|supermarket:siêu thị'],
  feelings: ['Feelings', 'cảm xúc', 'A2', 'excited:hào hứng|nervous:lo lắng|bored:buồn chán|lonely:cô đơn|proud:tự hào|scared:sợ hãi|jealous:ghen tị|surprised:ngạc nhiên'],
  cooking: ['Cooking verbs', 'cách nấu nướng', 'A2', 'boil:luộc, đun sôi|fry:chiên, rán|bake:nướng lò|grill:nướng vỉ|roast:quay|steam:hấp|chop:chặt, thái|stir:khuấy'],
  movement: ['Ways to move', 'cách di chuyển cơ thể', 'A2', 'run:chạy|jump:nhảy|walk:đi bộ|climb:leo, trèo|crawl:bò|hop:nhảy lò cò|swim:bơi|slide:trượt'],
  money: ['Money', 'tiền bạc', 'A2', 'cash:tiền mặt|wallet:cái ví|coin:đồng xu|price:giá tiền|receipt:hóa đơn|salary:tiền lương|discount:giảm giá|loan:khoản vay'],
  health: ['Health problems', 'vấn đề sức khỏe', 'A2', 'headache:đau đầu|fever:sốt|cough:ho|flu:bệnh cúm|toothache:đau răng|sore throat:đau họng|allergy:dị ứng|stomachache:đau bụng'],
  tech: ['Technology', 'công nghệ', 'A2', 'laptop:máy tính xách tay|keyboard:bàn phím|screen:màn hình|printer:máy in|charger:cục sạc|headphones:tai nghe|password:mật khẩu|website:trang web'],
  past: ['Past tense', 'động từ quá khứ', 'A2', 'went:đã đi (go)|ate:đã ăn (eat)|saw:đã thấy (see)|bought:đã mua (buy)|wrote:đã viết (write)|slept:đã ngủ (sleep)|drank:đã uống (drink)|took:đã lấy (take)'],
  // Cụm từ đi với động từ
  make: ['MAKE ___', 'đi với make', 'B1', 'a mistake:mắc lỗi|a decision:đưa ra quyết định|friends:kết bạn|a noise:gây tiếng ồn|a promise:hứa|progress:tiến bộ|an effort:nỗ lực'],
  do: ['DO ___', 'đi với do', 'B1', 'homework:làm bài tập|the dishes:rửa bát|the laundry:giặt đồ|your best:cố hết sức|research:nghiên cứu|a favor:giúp một việc|yoga:tập yoga'],
  take: ['TAKE ___', 'đi với take', 'B1', 'a photo:chụp ảnh|a taxi:bắt taxi|medicine:uống thuốc|a nap:chợp mắt|an exam:đi thi|a seat:ngồi xuống|part in:tham gia'],
  go: ['GO ___', 'đi với go', 'B1', 'fishing:đi câu cá|camping:đi cắm trại|abroad:ra nước ngoài|home:về nhà|jogging:đi chạy bộ|bankrupt:phá sản|sightseeing:đi ngắm cảnh'],
  // Giới từ thời gian
  in: ['IN ___', 'giới từ in', 'A2', 'July:vào tháng Bảy|2020:vào năm 2020|summer:vào mùa hè|the morning:vào buổi sáng|the 1990s:vào những năm 1990|winter:vào mùa đông|the future:trong tương lai'],
  on: ['ON ___', 'giới từ on', 'A2', 'Monday:vào thứ Hai|my birthday:vào sinh nhật tôi|May 5th:vào ngày 5/5|Friday night:vào tối thứ Sáu|weekdays:vào ngày thường|New Year\'s Day:vào ngày mùng 1 Tết Dương lịch|Sunday:vào Chủ nhật'],
  at: ['AT ___', 'giới từ at', 'A2', '7 o\'clock:lúc 7 giờ|night:vào ban đêm|noon:lúc 12 giờ trưa|midnight:lúc nửa đêm|lunchtime:vào giờ ăn trưa|sunrise:lúc mặt trời mọc|the moment:ngay lúc này'],
  // Từ đồng nghĩa
  big: ['= BIG', 'đồng nghĩa với big', 'B1', 'huge:to lớn|enormous:khổng lồ|giant:khổng lồ|massive:đồ sộ|large:lớn|gigantic:cực kỳ to'],
  small: ['= SMALL', 'đồng nghĩa với small', 'B1', 'tiny:bé xíu|little:nhỏ|miniature:thu nhỏ|microscopic:siêu nhỏ|mini:cỡ nhỏ|teeny:tí hon'],
  happy: ['= HAPPY', 'đồng nghĩa với happy', 'B1', 'glad:vui mừng|cheerful:vui vẻ|delighted:rất vui|joyful:hân hoan|pleased:hài lòng|overjoyed:vui sướng tột độ'],
  sad: ['= SAD', 'đồng nghĩa với sad', 'B1', 'unhappy:không vui|gloomy:ủ rũ|miserable:khổ sở|heartbroken:đau lòng|sorrowful:sầu não|tearful:rưng rưng'],
  angry: ['= ANGRY', 'đồng nghĩa với angry', 'B1', 'furious:giận dữ|mad:tức giận|annoyed:bực mình|irritated:khó chịu|outraged:phẫn nộ|enraged:nổi điên'],
  smart: ['= SMART', 'đồng nghĩa với smart', 'B1', 'clever:khéo léo, lanh lợi|intelligent:thông minh|brilliant:xuất sắc|gifted:có năng khiếu|wise:khôn ngoan|brainy:nhiều chất xám'],
  // Tiền tố phủ định
  un: ['UN- ___', 'un + từ', 'B1', 'happy:unhappy = không vui|lucky:unlucky = xui xẻo|fair:unfair = bất công|safe:unsafe = không an toàn|usual:unusual = khác thường|friendly:unfriendly = không thân thiện|healthy:unhealthy = không lành mạnh'],
  dis: ['DIS- ___', 'dis + từ', 'B1', 'agree:disagree = không đồng ý|appear:disappear = biến mất|connect:disconnect = ngắt kết nối|honest:dishonest = không trung thực|obey:disobey = không vâng lời|respect:disrespect = thiếu tôn trọng'],
  im: ['IM- ___', 'im + từ', 'B1', 'possible:impossible = không thể|polite:impolite = bất lịch sự|patient:impatient = thiếu kiên nhẫn|mature:immature = chưa chín chắn|perfect:imperfect = không hoàn hảo|mobile:immobile = bất động'],
};

const CATS = {};
for (const [id, [name, vi, cefr, list]] of Object.entries(RAW)) {
  CATS[id] = {
    id, name, vi, cefr,
    words: list.split('|').map(s => {
      const k = s.indexOf(':');
      return { en: s.slice(0, k), vi: s.slice(k + 1), cat: id, key: id + '/' + s.slice(0, k) };
    }),
  };
}
// Cách đọc đầy đủ để người học nghe cả cụm: "make a mistake", "on Monday", "unhappy"
const SAY = { make: 'make ', do: 'do ', take: 'take ', go: 'go ', in: 'in ', on: 'on ', at: 'at ', un: 'un', dis: 'dis', im: 'im' };
const fullForm = w => (SAY[w.cat] || '') + w.en;

// layers: số ô mỗi hàng, từ lớp dưới lên lớp trên. slots: số nhóm mở cùng lúc. hold: số ô giữ.
const TILE_LEVELS = [
  { cats: ['fruits', 'animals', 'colors'], slots: 3, hold: 4, layers: [[2, 3, 2], [3, 2]] },
  { cats: ['family', 'clothes', 'drinks', 'transport'], slots: 3, hold: 4, layers: [[3, 4, 3], [2, 3, 2]] },
  { cats: ['vegetables', 'jobs', 'body', 'weather'], slots: 3, hold: 4, layers: [[3, 4, 4, 3], [2, 3, 2]] },
  { cats: ['kitchen', 'sports', 'insects', 'school', 'fruits'], slots: 3, hold: 5, layers: [[4, 3, 4, 3, 4], [3, 2, 2, 3]] },
  { cats: ['in', 'on', 'at'], slots: 2, hold: 4, layers: [[2, 3, 4, 3], [2, 2, 2]] },
  { cats: ['feelings', 'town', 'sea', 'cooking', 'furniture'], slots: 3, hold: 5, layers: [[4, 4, 4, 4], [3, 3, 3], [2]] },
  { cats: ['make', 'do', 'take', 'go'], slots: 3, hold: 4, layers: [[4, 3, 4, 3], [3, 2, 3], [2]] },
  { cats: ['health', 'money', 'tech', 'nature', 'past', 'movement'], slots: 3, hold: 5, layers: [[4, 4, 4, 4, 4], [3, 2, 2, 3]] },
  { cats: ['un', 'dis', 'im'], slots: 2, hold: 4, layers: [[3, 4, 3], [2, 3], [1, 2]] },
  { cats: ['big', 'small', 'happy', 'sad', 'angry', 'smart'], slots: 3, hold: 5, layers: [[4, 4, 4, 4], [3, 3, 3], [2, 2]] },
];

// Bong bóng: mỗi nhóm 4 từ. extra: số lượt dư ngoài số lượt tối thiểu.
const BUBBLE_LEVELS = [
  { cats: ['fruits', 'colors', 'family'], extra: 10 },
  { cats: ['animals', 'clothes', 'drinks', 'weather'], extra: 10 },
  { cats: ['body', 'jobs', 'vegetables', 'transport'], extra: 9 },
  { cats: ['kitchen', 'sports', 'insects', 'school', 'fruits'], extra: 10 },
  { cats: ['in', 'on', 'at'], extra: 7, hint: 'Ghép các từ đi cùng một giới từ: in, on hoặc at' },
  { cats: ['feelings', 'town', 'sea', 'cooking', 'furniture', 'colors'], extra: 11 },
  { cats: ['make', 'do', 'take', 'go'], extra: 8, hint: 'Ghép các từ đi cùng một động từ: make, do, take hoặc go' },
  { cats: ['health', 'money', 'tech', 'nature', 'past', 'movement', 'vegetables'], extra: 12 },
  { cats: ['un', 'dis', 'im'], extra: 7, hint: 'Ghép các từ dùng chung tiền tố: un-, dis- hoặc im-' },
  { cats: ['big', 'small', 'happy', 'sad', 'angry', 'smart'], extra: 10, hint: 'Ghép các từ đồng nghĩa với nhau' },
];
