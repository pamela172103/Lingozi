// Kho từ có sẵn (A1, A2). Mỗi dòng: từ|loại|phiên âm|nghĩa|ví dụ|dịch ví dụ|hình
// Dùng cho Lộ trình, cho gợi ý khi nhập từ mới, và làm đáp án nhiễu.
const TOPICS = [];
const addTopic = (id, level, name, text) => TOPICS.push({ id, level, name, words: text.trim().split('\n').map(l => {
  const [en, pos, ipa, vi, ex, exVi, pic] = l.split('|');
  return { en, pos, ipa: '/' + ipa + '/', vi, ex, exVi, pic: pic || '' };
}) });

addTopic('people', 'A1', 'Gia đình và mọi người', `
mother|noun|ˈmʌðər|mẹ|My mother is a teacher.|Mẹ tôi là giáo viên.|👩
father|noun|ˈfɑːðər|bố|My father works in a bank.|Bố tôi làm việc ở ngân hàng.|👨
sister|noun|ˈsɪstər|chị gái, em gái|She is my little sister.|Em ấy là em gái của tôi.|👧
brother|noun|ˈbrʌðər|anh trai, em trai|My brother plays football every day.|Anh trai tôi chơi bóng đá mỗi ngày.|👦
baby|noun|ˈbeɪbi|em bé|The baby is sleeping now.|Em bé đang ngủ.|👶
friend|noun|frend|bạn bè, người bạn|He is my best friend.|Cậu ấy là bạn thân nhất của tôi.|
husband|noun|ˈhʌzbənd|chồng|Her husband cooks very well.|Chồng cô ấy nấu ăn rất ngon.|
wife|noun|waɪf|vợ|His wife is a doctor.|Vợ anh ấy là bác sĩ.|
child|noun|tʃaɪld|đứa trẻ|The child is afraid of dogs.|Đứa trẻ sợ chó.|🧒
parents|noun|ˈperənts|bố mẹ|I live with my parents.|Tôi sống cùng bố mẹ.|
grandmother|noun|ˈɡrænmʌðər|bà|My grandmother tells good stories.|Bà tôi kể chuyện rất hay.|👵
grandfather|noun|ˈɡrænfɑːðər|ông|My grandfather is eighty years old.|Ông tôi tám mươi tuổi.|👴
neighbor|noun|ˈneɪbər|hàng xóm|Our neighbor has two cats.|Hàng xóm của chúng tôi có hai con mèo.|
young|adjective|jʌŋ|trẻ|She is too young to drive.|Cô bé còn quá nhỏ để lái xe.|
old|adjective|oʊld|già, cũ|This is a very old house.|Đây là một ngôi nhà rất cũ.|
tall|adjective|tɔːl|cao|My brother is very tall.|Anh trai tôi rất cao.|`);

addTopic('food', 'A1', 'Đồ ăn thức uống', `
apple|noun|ˈæpl|quả táo|I eat an apple every morning.|Sáng nào tôi cũng ăn một quả táo.|🍎
bread|noun|bred|bánh mì|We need some bread for breakfast.|Chúng ta cần ít bánh mì cho bữa sáng.|🍞
rice|noun|raɪs|cơm, gạo|I have rice for lunch.|Tôi ăn cơm vào bữa trưa.|🍚
egg|noun|eɡ|quả trứng|She wants two eggs.|Cô ấy muốn hai quả trứng.|🥚
milk|noun|mɪlk|sữa|The milk is in the fridge.|Sữa ở trong tủ lạnh.|🥛
water|noun|ˈwɔːtər|nước|Can I have some water?|Cho tôi xin ít nước được không?|💧
chicken|noun|ˈtʃɪkɪn|con gà, thịt gà|He cooks chicken with garlic.|Anh ấy nấu thịt gà với tỏi.|🐔
cheese|noun|tʃiːz|phô mai|This sandwich has a lot of cheese.|Chiếc bánh kẹp này có nhiều phô mai.|🧀
banana|noun|bəˈnænə|quả chuối|Monkeys like bananas.|Khỉ thích chuối.|🍌
orange|noun|ˈɔːrɪndʒ|quả cam, màu cam|I drink orange juice.|Tôi uống nước cam.|🍊
cake|noun|keɪk|bánh ngọt|She made a chocolate cake.|Cô ấy làm một chiếc bánh sô cô la.|🎂
soup|noun|suːp|súp, canh|The soup is too hot.|Món canh nóng quá.|🍲
sugar|noun|ˈʃʊɡər|đường|I don't put sugar in my tea.|Tôi không cho đường vào trà.|
breakfast|noun|ˈbrekfəst|bữa sáng|Breakfast is at seven o'clock.|Bữa sáng lúc bảy giờ.|🍳
hungry|adjective|ˈhʌŋɡri|đói|I am hungry, let's eat.|Tôi đói rồi, ăn thôi.|
delicious|adjective|dɪˈlɪʃəs|ngon|This pizza is delicious.|Chiếc pizza này ngon quá.|`);

addTopic('home', 'A1', 'Nhà cửa', `
house|noun|haʊs|ngôi nhà|They live in a small house.|Họ sống trong một ngôi nhà nhỏ.|🏠
door|noun|dɔːr|cánh cửa|Please close the door.|Làm ơn đóng cửa lại.|🚪
window|noun|ˈwɪndoʊ|cửa sổ|Open the window, it's hot.|Mở cửa sổ đi, nóng quá.|🪟
table|noun|ˈteɪbl|cái bàn|The keys are on the table.|Chìa khóa ở trên bàn.|
chair|noun|tʃer|cái ghế|This chair is not comfortable.|Chiếc ghế này không thoải mái.|🪑
bed|noun|bed|cái giường|I go to bed at ten.|Tôi đi ngủ lúc mười giờ.|🛏️
kitchen|noun|ˈkɪtʃɪn|nhà bếp|My mother is in the kitchen.|Mẹ tôi đang ở trong bếp.|
bathroom|noun|ˈbæθruːm|phòng tắm|The bathroom is upstairs.|Phòng tắm ở trên lầu.|🛁
lamp|noun|læmp|cái đèn|Turn on the lamp, please.|Bật đèn lên giúp tôi.|
key|noun|kiː|chìa khóa|I can't find my key.|Tôi không tìm thấy chìa khóa.|🔑
mirror|noun|ˈmɪrər|cái gương|She looks in the mirror.|Cô ấy soi gương.|🪞
clean|adjective|kliːn|sạch|My room is clean now.|Phòng tôi giờ đã sạch.|
dirty|adjective|ˈdɜːrti|bẩn|Your shoes are dirty.|Giày của bạn bẩn rồi.|
garden|noun|ˈɡɑːrdn|khu vườn|There are roses in the garden.|Trong vườn có hoa hồng.|🏡
floor|noun|flɔːr|sàn nhà|The cat sleeps on the floor.|Con mèo ngủ trên sàn nhà.|
wall|noun|wɔːl|bức tường|There is a picture on the wall.|Có một bức tranh trên tường.|`);

addTopic('animals', 'A1', 'Động vật', `
dog|noun|dɔːɡ|con chó|The dog is running in the park.|Con chó đang chạy trong công viên.|🐶
cat|noun|kæt|con mèo|My cat likes fish.|Con mèo của tôi thích cá.|🐱
bird|noun|bɜːrd|con chim|A bird is singing in the tree.|Một con chim đang hót trên cây.|🐦
fish|noun|fɪʃ|con cá|There are many fish in the lake.|Trong hồ có nhiều cá.|🐟
horse|noun|hɔːrs|con ngựa|She can ride a horse.|Cô ấy biết cưỡi ngựa.|🐴
cow|noun|kaʊ|con bò|The cow gives us milk.|Con bò cho chúng ta sữa.|🐮
pig|noun|pɪɡ|con lợn|The farmer has ten pigs.|Bác nông dân có mười con lợn.|🐷
rabbit|noun|ˈræbɪt|con thỏ|The rabbit eats carrots.|Con thỏ ăn cà rốt.|🐰
monkey|noun|ˈmʌŋki|con khỉ|The monkey climbs the tree.|Con khỉ trèo lên cây.|🐵
elephant|noun|ˈelɪfənt|con voi|An elephant has a long nose.|Con voi có cái mũi dài.|🐘
tiger|noun|ˈtaɪɡər|con hổ|The tiger is hunting at night.|Con hổ đi săn vào ban đêm.|🐯
snake|noun|sneɪk|con rắn|Be careful, there is a snake!|Cẩn thận, có con rắn kìa!|🐍
mouse|noun|maʊs|con chuột|The cat is chasing a mouse.|Con mèo đang đuổi một con chuột.|🐭
duck|noun|dʌk|con vịt|The duck is swimming on the lake.|Con vịt đang bơi trên hồ.|🦆
turtle|noun|ˈtɜːrtl|con rùa|A turtle walks very slowly.|Con rùa đi rất chậm.|🐢
wild|adjective|waɪld|hoang dã|We saw wild animals in Africa.|Chúng tôi thấy động vật hoang dã ở châu Phi.|`);

addTopic('time', 'A1', 'Thời gian và thời tiết', `
today|adverb|təˈdeɪ|hôm nay|What are you doing today?|Hôm nay bạn làm gì?|
tomorrow|adverb|təˈmɔːroʊ|ngày mai|I will call you tomorrow.|Ngày mai tôi sẽ gọi cho bạn.|
yesterday|adverb|ˈjestərdeɪ|hôm qua|It rained yesterday.|Hôm qua trời mưa.|
morning|noun|ˈmɔːrnɪŋ|buổi sáng|I run in the morning.|Tôi chạy bộ vào buổi sáng.|🌅
night|noun|naɪt|ban đêm|The city is beautiful at night.|Thành phố rất đẹp vào ban đêm.|🌃
week|noun|wiːk|tuần|There are seven days in a week.|Một tuần có bảy ngày.|
month|noun|mʌnθ|tháng|My birthday is next month.|Sinh nhật tôi vào tháng sau.|📅
year|noun|jɪr|năm|This year is very busy.|Năm nay rất bận rộn.|
sun|noun|sʌn|mặt trời|The sun is very bright.|Mặt trời rất chói.|☀️
rain|noun|reɪn|mưa|The rain stopped at noon.|Cơn mưa tạnh vào buổi trưa.|🌧️
wind|noun|wɪnd|gió|The wind is strong today.|Hôm nay gió mạnh.|💨
snow|noun|snoʊ|tuyết|Children love playing in the snow.|Trẻ con thích chơi trong tuyết.|❄️
hot|adjective|hɑːt|nóng|It is hot in summer.|Mùa hè trời nóng.|🥵
cold|adjective|koʊld|lạnh|I feel cold without a jacket.|Không có áo khoác tôi thấy lạnh.|🥶
early|adverb|ˈɜːrli|sớm|She gets up early.|Cô ấy dậy sớm.|
late|adjective|leɪt|muộn, trễ|Sorry, I am late.|Xin lỗi, tôi đến trễ.|`);

addTopic('school', 'A1', 'Trường học', `
school|noun|skuːl|trường học|My school is near the park.|Trường tôi ở gần công viên.|🏫
teacher|noun|ˈtiːtʃər|giáo viên|The teacher is very kind.|Cô giáo rất tốt bụng.|👩‍🏫
student|noun|ˈstuːdnt|học sinh, sinh viên|There are thirty students in my class.|Lớp tôi có ba mươi học sinh.|🧑‍🎓
book|noun|bʊk|quyển sách|I read a book every week.|Tuần nào tôi cũng đọc một quyển sách.|📖
pencil|noun|ˈpensl|bút chì|Can I borrow your pencil?|Cho tôi mượn bút chì của bạn được không?|✏️
lesson|noun|ˈlesn|bài học|The English lesson starts at eight.|Bài học tiếng Anh bắt đầu lúc tám giờ.|
question|noun|ˈkwestʃən|câu hỏi|May I ask a question?|Tôi hỏi một câu được không?|❓
answer|noun|ˈænsər|câu trả lời|Your answer is correct.|Câu trả lời của bạn đúng.|
homework|noun|ˈhoʊmwɜːrk|bài tập về nhà|I finish my homework before dinner.|Tôi làm xong bài tập trước bữa tối.|
learn|verb|lɜːrn|học|We learn ten new words a day.|Chúng tôi học mười từ mới mỗi ngày.|
read|verb|riːd|đọc|She likes to read stories.|Cô ấy thích đọc truyện.|
write|verb|raɪt|viết|Write your name here.|Viết tên của bạn vào đây.|✍️
listen|verb|ˈlɪsn|lắng nghe|Listen to the teacher, please.|Hãy lắng nghe cô giáo.|👂
speak|verb|spiːk|nói|Do you speak English?|Bạn có nói tiếng Anh không?|🗣️
easy|adjective|ˈiːzi|dễ|This exercise is easy.|Bài tập này dễ.|
difficult|adjective|ˈdɪfɪkəlt|khó|The test was very difficult.|Bài kiểm tra rất khó.|`);

addTopic('daily', 'A1', 'Hoạt động hằng ngày', `
wake up|verb|weɪk ʌp|thức dậy|I wake up at six o'clock.|Tôi thức dậy lúc sáu giờ.|⏰
wash|verb|wɑːʃ|rửa, giặt|Wash your hands before you eat.|Rửa tay trước khi ăn.|🧼
eat|verb|iːt|ăn|We eat dinner together.|Chúng tôi ăn tối cùng nhau.|
drink|verb|drɪŋk|uống|I drink coffee in the morning.|Tôi uống cà phê vào buổi sáng.|
sleep|verb|sliːp|ngủ|Babies sleep a lot.|Em bé ngủ rất nhiều.|😴
work|verb|wɜːrk|làm việc|She works in a hospital.|Cô ấy làm việc ở bệnh viện.|
play|verb|pleɪ|chơi|The kids play in the yard.|Bọn trẻ chơi trong sân.|
walk|verb|wɔːk|đi bộ|I walk to school.|Tôi đi bộ đến trường.|🚶
run|verb|rʌn|chạy|He can run very fast.|Cậu ấy chạy rất nhanh.|🏃
cook|verb|kʊk|nấu ăn|My father cooks on Sundays.|Bố tôi nấu ăn vào Chủ nhật.|
buy|verb|baɪ|mua|I want to buy a new phone.|Tôi muốn mua điện thoại mới.|🛒
open|verb|ˈoʊpən|mở|The shop opens at nine.|Cửa hàng mở cửa lúc chín giờ.|
close|verb|kloʊz|đóng|Close your books, please.|Các em gấp sách lại.|
help|verb|help|giúp đỡ|Can you help me?|Bạn giúp tôi được không?|
wait|verb|weɪt|chờ đợi|Wait for me at the station.|Chờ tôi ở nhà ga nhé.|⏳
tired|adjective|ˈtaɪərd|mệt mỏi|I feel tired after work.|Tôi thấy mệt sau giờ làm.|😫`);

addTopic('body', 'A1', 'Cơ thể và quần áo', `
head|noun|hed|đầu|He hit his head on the door.|Anh ấy va đầu vào cửa.|
hand|noun|hænd|bàn tay|Raise your hand if you know.|Giơ tay nếu bạn biết.|✋
eye|noun|aɪ|mắt|She has blue eyes.|Cô ấy có đôi mắt xanh.|👁️
ear|noun|ɪr|tai|Rabbits have long ears.|Thỏ có đôi tai dài.|👂
nose|noun|noʊz|mũi|My nose is cold.|Mũi tôi bị lạnh.|👃
mouth|noun|maʊθ|miệng|Open your mouth, please.|Há miệng ra nào.|👄
tooth|noun|tuːθ|răng|I have a bad tooth.|Tôi bị sâu một cái răng.|🦷
leg|noun|leɡ|chân|My legs hurt after running.|Chân tôi đau sau khi chạy.|🦵
foot|noun|fʊt|bàn chân|My left foot is bigger.|Bàn chân trái của tôi to hơn.|🦶
hair|noun|her|tóc|She has long black hair.|Cô ấy có mái tóc đen dài.|
shirt|noun|ʃɜːrt|áo sơ mi|He is wearing a white shirt.|Anh ấy mặc áo sơ mi trắng.|👔
shoes|noun|ʃuːz|đôi giày|These shoes are too small.|Đôi giày này chật quá.|👟
hat|noun|hæt|cái mũ|Wear a hat in the sun.|Đội mũ khi ra nắng.|👒
dress|noun|dres|váy liền|That dress looks great on you.|Bạn mặc chiếc váy đó rất đẹp.|👗
pants|noun|pænts|quần dài|He bought a pair of pants.|Anh ấy mua một chiếc quần dài.|👖
wear|verb|wer|mặc, đeo|I wear glasses at work.|Tôi đeo kính khi làm việc.|`);

addTopic('travel', 'A2', 'Du lịch và đi lại', `
airport|noun|ˈerpɔːrt|sân bay|We arrived at the airport early.|Chúng tôi đến sân bay sớm.|🛫
ticket|noun|ˈtɪkɪt|vé|I booked two train tickets.|Tôi đã đặt hai vé tàu.|🎫
passport|noun|ˈpæspɔːrt|hộ chiếu|Don't forget your passport.|Đừng quên hộ chiếu.|🛂
luggage|noun|ˈlʌɡɪdʒ|hành lý|My luggage is very heavy.|Hành lý của tôi rất nặng.|🧳
hotel|noun|hoʊˈtel|khách sạn|The hotel is close to the beach.|Khách sạn gần bãi biển.|🏨
map|noun|mæp|bản đồ|Look at the map on your phone.|Hãy xem bản đồ trên điện thoại.|🗺️
trip|noun|trɪp|chuyến đi|Our trip lasted five days.|Chuyến đi của chúng tôi kéo dài năm ngày.|
flight|noun|flaɪt|chuyến bay|The flight was delayed.|Chuyến bay bị hoãn.|✈️
station|noun|ˈsteɪʃn|nhà ga, trạm|The bus stops near the station.|Xe buýt dừng gần nhà ga.|🚉
abroad|adverb|əˈbrɔːd|ở nước ngoài|She studies abroad.|Cô ấy du học ở nước ngoài.|
arrive|verb|əˈraɪv|đến nơi|The train arrives at noon.|Tàu đến lúc trưa.|
leave|verb|liːv|rời đi|We leave tomorrow morning.|Sáng mai chúng tôi đi.|
visit|verb|ˈvɪzɪt|thăm, tham quan|I want to visit Japan.|Tôi muốn đi thăm Nhật Bản.|
beach|noun|biːtʃ|bãi biển|The beach is full of people.|Bãi biển đông kín người.|🏖️
guide|noun|ɡaɪd|hướng dẫn viên|Our guide spoke three languages.|Hướng dẫn viên của chúng tôi nói ba thứ tiếng.|
crowded|adjective|ˈkraʊdɪd|đông đúc|The market is crowded on Sunday.|Chợ đông đúc vào Chủ nhật.|`);

addTopic('shopping', 'A2', 'Mua sắm và tiền bạc', `
price|noun|praɪs|giá tiền|The price is too high.|Giá cao quá.|🏷️
cheap|adjective|tʃiːp|rẻ|This shop sells cheap clothes.|Cửa hàng này bán quần áo rẻ.|
expensive|adjective|ɪkˈspensɪv|đắt|That watch is very expensive.|Chiếc đồng hồ đó rất đắt.|💎
discount|noun|ˈdɪskaʊnt|giảm giá|Students get a ten percent discount.|Sinh viên được giảm giá mười phần trăm.|
receipt|noun|rɪˈsiːt|hóa đơn, biên lai|Keep the receipt for a refund.|Giữ biên lai để được hoàn tiền.|🧾
cash|noun|kæʃ|tiền mặt|Can I pay in cash?|Tôi trả tiền mặt được không?|💵
customer|noun|ˈkʌstəmər|khách hàng|The customer asked for help.|Khách hàng nhờ giúp đỡ.|
spend|verb|spend|tiêu, dành|I spend too much on coffee.|Tôi tiêu quá nhiều vào cà phê.|
save|verb|seɪv|tiết kiệm, cứu|We save money every month.|Tháng nào chúng tôi cũng tiết kiệm tiền.|🐷
borrow|verb|ˈbɑːroʊ|mượn|May I borrow your umbrella?|Tôi mượn ô của bạn được không?|
lend|verb|lend|cho mượn|He lent me his bike.|Anh ấy cho tôi mượn xe đạp.|
sell|verb|sel|bán|They sell fresh fruit.|Họ bán trái cây tươi.|
size|noun|saɪz|kích cỡ|Do you have a bigger size?|Bạn có cỡ lớn hơn không?|
try on|verb|traɪ ɑːn|mặc thử|Can I try on this jacket?|Tôi mặc thử áo khoác này được không?|
wallet|noun|ˈwɑːlɪt|cái ví|I left my wallet at home.|Tôi để quên ví ở nhà.|👛
quality|noun|ˈkwɑːləti|chất lượng|The quality is really good.|Chất lượng thật sự tốt.|`);

addTopic('health', 'A2', 'Sức khỏe', `
doctor|noun|ˈdɑːktər|bác sĩ|You should see a doctor.|Bạn nên đi khám bác sĩ.|👨‍⚕️
hospital|noun|ˈhɑːspɪtl|bệnh viện|He was in hospital for a week.|Anh ấy nằm viện một tuần.|🏥
medicine|noun|ˈmedɪsn|thuốc|Take this medicine after meals.|Uống thuốc này sau bữa ăn.|💊
headache|noun|ˈhedeɪk|đau đầu|I have a terrible headache.|Tôi đau đầu kinh khủng.|🤕
fever|noun|ˈfiːvər|sốt|The child has a high fever.|Đứa trẻ sốt cao.|🤒
cough|verb|kɔːf|ho|He coughed all night.|Anh ấy ho suốt đêm.|
healthy|adjective|ˈhelθi|khỏe mạnh, lành mạnh|Vegetables are healthy.|Rau tốt cho sức khỏe.|🥦
sick|adjective|sɪk|ốm|She is sick and can't come.|Cô ấy bị ốm và không đến được.|
pain|noun|peɪn|cơn đau|I feel pain in my back.|Tôi thấy đau ở lưng.|
rest|verb|rest|nghỉ ngơi|You need to rest for two days.|Bạn cần nghỉ ngơi hai ngày.|
exercise|noun|ˈeksərsaɪz|bài tập, sự tập luyện|Exercise makes you stronger.|Tập luyện giúp bạn khỏe hơn.|🏋️
diet|noun|ˈdaɪət|chế độ ăn|A good diet is important.|Chế độ ăn tốt rất quan trọng.|🥗
weight|noun|weɪt|cân nặng|He wants to lose weight.|Anh ấy muốn giảm cân.|⚖️
strong|adjective|strɔːŋ|khỏe, mạnh|You need strong arms to climb.|Bạn cần đôi tay khỏe để leo trèo.|💪
weak|adjective|wiːk|yếu|I felt weak after the flu.|Tôi thấy yếu sau trận cúm.|
dentist|noun|ˈdentɪst|nha sĩ|I go to the dentist twice a year.|Tôi đi nha sĩ mỗi năm hai lần.|`);

addTopic('feelings', 'A2', 'Cảm xúc và tính cách', `
happy|adjective|ˈhæpi|vui, hạnh phúc|I am happy to see you.|Tôi rất vui khi gặp bạn.|😊
sad|adjective|sæd|buồn|He looks sad today.|Hôm nay trông anh ấy buồn.|😢
angry|adjective|ˈæŋɡri|tức giận|My boss is angry with me.|Sếp đang giận tôi.|😠
afraid|adjective|əˈfreɪd|sợ|Don't be afraid of mistakes.|Đừng sợ mắc lỗi.|😨
excited|adjective|ɪkˈsaɪtɪd|hào hứng|The kids are excited about the trip.|Bọn trẻ hào hứng về chuyến đi.|🤩
bored|adjective|bɔːrd|buồn chán|I am bored with this game.|Tôi chán trò này rồi.|🥱
worried|adjective|ˈwɜːrid|lo lắng|She is worried about the exam.|Cô ấy lo lắng về kỳ thi.|😟
proud|adjective|praʊd|tự hào|We are proud of our team.|Chúng tôi tự hào về đội mình.|
surprised|adjective|sərˈpraɪzd|ngạc nhiên|I was surprised by the news.|Tôi ngạc nhiên vì tin đó.|😲
lonely|adjective|ˈloʊnli|cô đơn|He felt lonely in the big city.|Anh ấy thấy cô đơn ở thành phố lớn.|
kind|adjective|kaɪnd|tốt bụng|It is kind of you to help.|Bạn thật tốt bụng khi giúp đỡ.|
friendly|adjective|ˈfrendli|thân thiện|People here are friendly.|Người dân ở đây thân thiện.|
lazy|adjective|ˈleɪzi|lười biếng|Don't be lazy, clean your room.|Đừng lười, dọn phòng đi.|🦥
brave|adjective|breɪv|dũng cảm|The brave girl saved the dog.|Cô bé dũng cảm đã cứu con chó.|
shy|adjective|ʃaɪ|nhút nhát|He is too shy to speak.|Cậu ấy quá nhút nhát để nói.|🫣
funny|adjective|ˈfʌni|hài hước, buồn cười|She told a funny story.|Cô ấy kể một câu chuyện buồn cười.|😂`);

addTopic('work', 'A2', 'Công việc', `
job|noun|dʒɑːb|công việc|She is looking for a job.|Cô ấy đang tìm việc.|💼
office|noun|ˈɔːfɪs|văn phòng|Our office is on the third floor.|Văn phòng chúng tôi ở tầng ba.|🏢
boss|noun|bɔːs|sếp|My boss is on holiday.|Sếp của tôi đang nghỉ phép.|
meeting|noun|ˈmiːtɪŋ|cuộc họp|The meeting starts at two.|Cuộc họp bắt đầu lúc hai giờ.|
salary|noun|ˈsæləri|tiền lương|He gets a good salary.|Anh ấy có mức lương tốt.|💰
interview|noun|ˈɪntərvjuː|cuộc phỏng vấn|I have an interview on Monday.|Tôi có buổi phỏng vấn vào thứ Hai.|
experience|noun|ɪkˈspɪriəns|kinh nghiệm|You need two years of experience.|Bạn cần hai năm kinh nghiệm.|
engineer|noun|ˌendʒɪˈnɪr|kỹ sư|My uncle is an engineer.|Chú tôi là kỹ sư.|👷
nurse|noun|nɜːrs|y tá|The nurse checked my temperature.|Y tá kiểm tra nhiệt độ của tôi.|👩‍⚕️
send|verb|send|gửi|I will send you an email.|Tôi sẽ gửi email cho bạn.|📤
finish|verb|ˈfɪnɪʃ|hoàn thành|Finish the report by Friday.|Hoàn thành báo cáo trước thứ Sáu.|🏁
plan|noun|plæn|kế hoạch|We need a better plan.|Chúng ta cần một kế hoạch tốt hơn.|
busy|adjective|ˈbɪzi|bận rộn|I am busy this afternoon.|Chiều nay tôi bận.|
company|noun|ˈkʌmpəni|công ty|The company has fifty workers.|Công ty có năm mươi nhân viên.|
colleague|noun|ˈkɑːliːɡ|đồng nghiệp|My colleague helped me a lot.|Đồng nghiệp đã giúp tôi rất nhiều.|
quit|verb|kwɪt|nghỉ việc, từ bỏ|She quit her job last month.|Cô ấy nghỉ việc tháng trước.|`);

addTopic('nature', 'A2', 'Thiên nhiên', `
mountain|noun|ˈmaʊntn|ngọn núi|We climbed the mountain together.|Chúng tôi leo núi cùng nhau.|⛰️
river|noun|ˈrɪvər|dòng sông|The river is deep here.|Dòng sông ở đây sâu.|🏞️
forest|noun|ˈfɔːrɪst|khu rừng|Bears live in this forest.|Gấu sống trong khu rừng này.|🌲
island|noun|ˈaɪlənd|hòn đảo|They spent a week on the island.|Họ ở trên đảo một tuần.|🏝️
desert|noun|ˈdezərt|sa mạc|It rarely rains in the desert.|Sa mạc hiếm khi có mưa.|🏜️
lake|noun|leɪk|cái hồ|The lake freezes in winter.|Hồ đóng băng vào mùa đông.|
flower|noun|ˈflaʊər|bông hoa|He gave her a flower.|Anh ấy tặng cô ấy một bông hoa.|🌸
tree|noun|triː|cái cây|We sat under a big tree.|Chúng tôi ngồi dưới một cây to.|🌳
leaf|noun|liːf|chiếc lá|A yellow leaf fell on the ground.|Một chiếc lá vàng rơi xuống đất.|🍃
star|noun|stɑːr|ngôi sao|You can see many stars tonight.|Tối nay bạn có thể thấy nhiều sao.|⭐
moon|noun|muːn|mặt trăng|The moon is full tonight.|Đêm nay trăng tròn.|🌕
cloud|noun|klaʊd|đám mây|There is not a cloud in the sky.|Trên trời không một gợn mây.|☁️
storm|noun|stɔːrm|cơn bão|The storm damaged many houses.|Cơn bão làm hỏng nhiều ngôi nhà.|⛈️
earth|noun|ɜːrθ|trái đất|The earth moves around the sun.|Trái đất quay quanh mặt trời.|🌍
sky|noun|skaɪ|bầu trời|The sky turned red at sunset.|Bầu trời chuyển đỏ lúc hoàng hôn.|
grow|verb|ɡroʊ|mọc, lớn lên|Rice grows well here.|Lúa mọc tốt ở đây.|🌱`);

addTopic('tech', 'A2', 'Công nghệ', `
computer|noun|kəmˈpjuːtər|máy tính|My computer is very slow.|Máy tính của tôi rất chậm.|🖥️
screen|noun|skriːn|màn hình|The screen is broken.|Màn hình bị vỡ.|
keyboard|noun|ˈkiːbɔːrd|bàn phím|This keyboard is too loud.|Bàn phím này kêu to quá.|⌨️
password|noun|ˈpæswɜːrd|mật khẩu|I forgot my password again.|Tôi lại quên mật khẩu rồi.|🔒
download|verb|ˌdaʊnˈloʊd|tải xuống|You can download the app for free.|Bạn có thể tải ứng dụng miễn phí.|⬇️
click|verb|klɪk|nhấp chuột|Click the button to start.|Nhấp vào nút để bắt đầu.|🖱️
search|verb|sɜːrtʃ|tìm kiếm|Search for the word online.|Hãy tìm từ đó trên mạng.|🔍
message|noun|ˈmesɪdʒ|tin nhắn|She sent me a message.|Cô ấy gửi tôi một tin nhắn.|💬
battery|noun|ˈbætəri|pin|My phone battery is low.|Điện thoại của tôi sắp hết pin.|🔋
charge|verb|tʃɑːrdʒ|sạc|I need to charge my phone.|Tôi cần sạc điện thoại.|🔌
file|noun|faɪl|tệp tin|Save the file on your desktop.|Lưu tệp tin ở màn hình chính.|📁
delete|verb|dɪˈliːt|xóa|Don't delete these photos.|Đừng xóa những bức ảnh này.|🗑️
share|verb|ʃer|chia sẻ|He shared the link with us.|Anh ấy chia sẻ đường dẫn với chúng tôi.|
fix|verb|fɪks|sửa chữa|Can you fix my laptop?|Bạn sửa máy tính của tôi được không?|🔧
camera|noun|ˈkæmərə|máy ảnh|This camera takes great photos.|Máy ảnh này chụp ảnh rất đẹp.|📷
robot|noun|ˈroʊbɑːt|rô bốt|The robot cleans the floor.|Con rô bốt lau sàn nhà.|🤖`);
