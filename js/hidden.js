/* ============================================================================
   옥에 갇힌 숨은 인물 · 감옥에서의 자결
   ① 숨은 인물: 시나리오마다 어느 고을 옥에 이름난 이가 갇혀 있다. 인물 목록에는 없고, 구해 내야 우리 사람이 된다
      - 알아내기: 0 모름 → 1 소문(어느 나라 옥인지) → 2 갇힌 고을까지. 달마다 소문이 돌고, 주막에서 한 순배 사거나 그 고을을 첩보·잠입하면 안다
      - 구하기: 잠입해서 직접 · 인물에게 구출 계략 · 그 고을을 함락 · (우리 나라 옥이면) 감옥에서 풀어 주고 권유
      - G.hid {열쇠:{s jail|free|dead, r 고을, by 가둔 나라, kn{나라:1|2}, sp 그림, ask 권유한 달, n 간 나라}}  모두가 함께 쓴다
   ② 자결: 사로잡힌 내가 스스로 목숨을 끊고 다른 인물로 이어 간다
   ============================================================================ */
MP_SHARED.add('hid');
// st [통솔,무력,지력,정치,매력] · r 고을 번호(나라 이름이면 그 도읍) · cul 얼굴·옷차림을 따를 나라 · kd 이야기의 바탕 · home 알아보고 받아들이는 나라 · men 구하면 함께 오는 옛 부하
const HIDDEN={
  bc37:[
    {k:'haemosu',nm:'해모수',age:47,role:'장군',st:[93,95,86,66,94],r:4,cul:'고구려',kd:'드라마',ttl:'다물군의 대장',ps:'loyal',sk:['hero','roar'],home:['고구려'],child:['고주몽'],bond:{'유화':70,'금와왕':25},men:600,
      rum:'스무 해 전 한나라 군사를 떨게 했던 다물군의 대장이 아직 살아 있다 한다. 국경 어느 고을의 깊은 옥에 이름도 없이 갇혀 있다는 것이다.',
      who:'옛 조선의 유민을 모아 다물군을 이끌고 한나라 철기군과 맞섰던 장수. 세상은 그가 죽은 줄 알지만, 현도군의 옥에서 스무 해를 버텼다. 고구려왕 주몽의 아버지다.',
      say:'"햇빛이 이리도 밝았던가…. 아직 다물의 깃발을 기억하는 이가 있다니, 이 늙은 몸을 한 번 더 써 보겠소."',
      meet:['고주몽','"주몽이라 하였느냐. …그 눈매가 유화를 꼭 닮았구나. 내 너를 알아보지 못할 뻔하였다."']},
    {k:'yuhwa',nm:'유화',age:40,role:'책사',fem:1,st:[38,28,82,78,94],r:'부여',cul:'부여',kd:'사서',ttl:'하백의 딸',ps:'warm',sk:['virtue','farm'],home:['고구려'],child:['고주몽'],bond:{'해모수':70},
      rum:'부여 궁의 별궁에 한 부인이 갇혀 지낸다 한다. 남쪽으로 달아난 활 잘 쏘는 이의 어머니라 하였다.',
      who:'하백의 딸이자 주몽의 어머니. 아들이 부여를 떠난 뒤로 별궁을 나서지 못한다. 아들에게 오곡의 씨앗을 싸 주었다고 전한다.',
      say:'"보리 씨앗을 아직 품고 있었습니다. 이제야 제 손으로 심을 수 있겠군요."',meet:['고주몽','"큰 나라를 세웠다는 말을 바람결에 들었다. 장하구나, 내 아들아."']}],
  bc18:[
    {k:'mopalmo',nm:'모팔모',age:55,role:'책사',st:[48,66,86,80,78],r:'부여',cul:'부여',kd:'드라마',ttl:'철기방의 야철대장',ps:'warm',sk:['craft','drill'],home:['고구려'],bond:{'오이':45,'마리':45,'협보':45,'재사':35,'묵거':35},
      rum:'한나라 칼을 부러뜨리는 강철을 만든다는 대장장이가 부여 도읍의 옥에 묶여 있다 한다. 만드는 법을 끝내 말하지 않아서라고 한다.',
      who:'부여 철기방의 우두머리였던 대장장이. 강한 칼을 만드는 비법을 주몽에게만 알려 주었다가 옥에 갇혔다.',
      say:'"망치부터 주십시오! 손이 굳기 전에 칼 한 자루는 두드려 봐야 살아 있는 줄 알겠습니다."'}],
  s53:[
    {k:'maro',nm:'마로',age:54,role:'장군',st:[76,90,62,48,74],r:'부여',cul:'고구려',kd:'사서',ttl:'긴 창의 장수',ps:'loyal',sk:['charge','iron'],home:['고구려'],bond:{'을두지':40},men:200,
      rum:'서른 해 전 부여를 치러 갔다가 돌아오지 못한 창잡이가 아직 부여 옥에서 창 쓰는 시늉을 한다고 한다.',
      who:'대무신왕이 부여를 칠 때 긴 창을 들고 길잡이를 자청한 적곡 사람. 진창에서 물러날 때 뒤를 막다가 붙잡혔다. (붙잡힌 뒤의 이야기는 상상)',
      say:'"무휼 임금은… 돌아가셨습니까. 그렇다면 이 창은 그 손자에게 바치겠습니다."'},
    {k:'haeik',nm:'해익',age:19,role:'책사',st:[62,56,76,74,80],r:5,cul:'고구려',kd:'사서',ttl:'버려진 태자',ps:'cool',sk:['envoy','talent'],home:[],
      rum:'두로의 칼에 죽은 임금에게 태자가 있었다 한다. 옛 도읍의 외진 옥에 이름을 빼앗긴 젊은이가 있다는 말이 돈다.',
      who:'모본왕의 태자. 아버지가 시해된 뒤 신하들이 "사직을 맡기에 모자란다"며 물리치고 태조왕을 세웠다.',
      say:'"임금 자리는 바라지 않습니다. 다만 모자란 사람이 아니었다는 것을 보이고 싶습니다."'}],
  s194:[
    {k:'jeonju',nm:'전주',age:25,role:'책사',st:[78,68,86,82,88],r:65,cul:'후한',kd:'사서',ttl:'옛 주인의 무덤에 운 선비',ps:'loyal',sk:['foresight','virtue'],home:[],
      rum:'공손찬이 죽인 유우의 무덤에 가서 곡을 한 선비가 유주의 군영에 갇혔다 한다. 사람들이 의롭다 여겨 죽이지도 못한다고 한다.',
      who:'유주목 유우의 사자로 장안에 다녀온 우북평의 선비. 돌아와 보니 주인은 공손찬의 손에 죽어 있었고, 그 무덤에 예를 올렸다가 갇혔다.',
      say:'"의로운 이의 부름이라면 산속에 숨을 까닭이 없겠지요."'}],
  s246:[
    {k:'biyeon',nm:'비연',age:52,role:'장군',st:[80,80,66,54,62],r:2,cul:'공손씨',kd:'사서',ttl:'연왕의 마지막 장수',ps:'bold',sk:['siegeDef','iron'],home:['고구려'],men:300,
      rum:'요동의 공손씨가 무너질 때 사마의에 맞섰던 장수가 양평의 옥에 여덟 해째 묶여 있다 한다.',
      who:'공손연의 장수로 요수에서 사마의의 대군을 막았다. 양평이 떨어진 뒤의 일은 기록에 없다. (옥에 갇힌 이야기는 상상)',
      say:'"요동의 길이라면 눈을 감고도 갑니다. 위나라 놈들에게 갚을 빚이 있소이다."'}],
  s313:[
    {k:'gocheom',nm:'고첨',age:40,role:'책사',st:[64,56,86,88,80],r:'선비',cul:'후조',kd:'사서',ttl:'굽히지 않는 선비',ps:'just',sk:['envoy','farm'],home:[],bond:{'배억':-15},
      rum:'모용외가 몇 번이나 찾아가 벼슬을 권해도 돌아눕는다는 선비가 극성의 외딴 집에 갇혀 있다 한다.',
      who:'난리를 피해 요동으로 온 발해 사람. 모용외가 재주를 아껴 붙들어 두었으나 끝내 따르지 않았다. (기록보다 몇 해 앞당긴 이야기)',
      say:'"사람을 가두어 놓고 마음을 달라는 이를 섬길 수는 없었습니다. 그대는 문부터 열어 주시는군요."'}],
  s342:[
    {k:'danran',nm:'단란',age:46,role:'장군',st:[82,87,62,50,70],r:65,cul:'선비',kd:'사서',ttl:'단부 선비의 맹장',ps:'bold',sk:['horse','charge'],home:[],bond:{'모용황':-30},men:300,
      rum:'모용씨와 다투다 땅을 잃은 단부의 장수가 후조의 북쪽 군영에 묶여 있다 한다. 말만 주면 그날로 요하를 건널 사람이라 한다.',
      who:'단부 대인의 아우로 모용황을 여러 번 괴롭힌 장수. 부족이 흩어진 뒤 붙잡혀 넘겨졌다. (기록보다 한 해 앞당긴 이야기)',
      say:'"말 한 필과 칼 한 자루. 그거면 모용황의 잠을 설치게 해 드리지."'}],
  s371:[
    {k:'yangchim',nm:'양침',age:42,role:'책사',st:[58,40,88,86,78],r:78,cul:'전진',kd:'사서',ttl:'옥에서 나라의 망함을 맞힌 사신',ps:'just',sk:['foresight','envoy'],home:[],
      rum:'전연이 망할 것을 미리 말했다가 업성 옥에 갇힌 사신이 있다 한다. 나라가 바뀐 뒤에도 풀어 주는 것을 다들 잊었다고 한다.',
      who:'전연의 사신으로 전진에 다녀와 위태로움을 알렸으나 도리어 내통했다는 의심을 사 업성 옥에 갇혔다. (풀려나지 못했다는 것은 상상)',
      say:'"제 말이 맞은 것이 기쁘지 않았습니다. 이번에는 들어 줄 분을 만나고 싶군요."'}],
  s392:[
    {k:'gobal',nm:'고발',age:46,role:'장군',st:[78,82,70,64,74],r:40,cul:'고구려',kd:'사서',ttl:'용성에 끌려간 고구려 왕족',ps:'loyal',sk:['horse','inspire'],home:['고구려'],child:['고운'],men:200,
      rum:'모용황이 환도성을 불태울 때 끌려간 고구려 왕족의 후손이 용성에 묶여 산다 한다. 아침마다 동쪽을 보고 절을 올린다고 한다.',
      who:'고구려 왕실의 갈래로, 아버지 고화 때 용성으로 끌려갔다. 뒷날 북연의 임금이 되는 고운의 아버지다.',
      say:'"쉰 해입니다. 아버지는 끝내 이 문을 나서지 못하셨습니다. …동쪽으로 가는 길이 어느 쪽입니까."'}],
  s475:[
    {k:'domi',nm:'도미부인',age:27,role:'책사',fem:1,st:[36,30,86,72,96],r:21,cul:'백제',kd:'설화',ttl:'임금을 속인 여인',ps:'cool',sk:['spy','virtue'],home:[],
      rum:'임금의 부름을 두 번이나 속여 넘긴 목수의 아내가 한성의 궁 안에 갇혀 있다 한다. 남편은 눈을 잃고 강물에 띄워졌다고 한다.',
      who:'백제 목수 도미의 아내. 임금이 거짓과 위세로 빼앗으려 하였으나 꾀로 물리쳤다고 『삼국사기』 열전에 전한다.',
      say:'"강가에 빈 배가 있을 것입니다. …그 배가 저를 여기까지 데려다줄 줄은 몰랐습니다."'}],
  s501:[
    {k:'hanju',nm:'한주',age:20,role:'책사',fem:1,st:[42,34,80,74,95],r:'백제',cul:'백제',kd:'설화',ttl:'개백 고을의 여인',ps:'loyal',sk:['virtue','spy'],home:['고구려'],bond:{'고흥안':85},
      rum:'태수의 청을 물리친 개백 고을의 여인이 옥에 갇혀 "이 몸이 죽고 죽어"로 시작하는 노래만 부른다 한다. 기다리는 이가 고구려 사람이라고 한다.',
      who:'장사꾼 차림으로 숨어든 고구려 태자 흥안과 마음을 나눈 여인. 태수의 혼인 요구를 물리쳐 옥에 갇혔다. 장군 을밀이 광대로 꾸미고 들어가 구했다고 전한다.',
      say:'"님 향한 마음이야 가실 줄이 있으랴 하였더니, 정말로 문이 열리는군요."',meet:['고흥안','"높은 산에 봉화를 올리겠다 하시더니… 늦으셨습니다."']}],
  s550:[
    {k:'uhae',nm:'우해왕',age:61,role:'장군',st:[80,86,58,56,76],r:'신라',cul:'신라',kd:'설화',ttl:'우산국의 마지막 임금',ps:'bold',sk:['navy','hero'],home:[],bond:{'이사부':-20},men:200,
      rum:'나무 사자에 속아 섬을 내준 우산국의 임금이 금성 옥에서 아직도 파도 소리를 듣는다 한다.',
      who:'바다를 주름잡던 우산국의 임금. 이사부가 배에 실은 나무 사자에 속아 항복했다고 전한다. 투구를 벗어 던진 자리가 투구봉이 되었다고 한다.',
      say:'"나무 사자였다지? 허허, 서른 해를 웃었네. 배를 주게. 이번에는 내가 속여 봄세."'}],
  s554:[
    {k:'mamu',nm:'마무',age:44,role:'책사',st:[60,50,84,86,78],r:23,cul:'백제',kd:'사서',ttl:'성왕의 팔다리 같은 신하',ps:'loyal',sk:['envoy','trade'],home:['백제'],bond:{'부여창':55,'성왕':60},
      rum:'백제 임금이 팔다리처럼 아끼던 신하가 신라의 북쪽 고을에 붙들려 있다 한다. 나라의 속사정을 끝내 입에 올리지 않는다고 한다.',
      who:'『일본서기』에 "왕의 팔다리 같은 신하"라 적힌 백제의 나솔. 왜와 가야를 오가며 성왕의 뜻을 전했다. (붙잡힌 이야기는 상상)',
      say:'"임금께 전할 말이 아직 남아 있습니다. 머릿속에 다 적어 두었습니다."'}],
  s612:[
    {k:'jeokyang',nm:'적양',age:38,role:'장군',st:[80,87,64,54,82],r:68,cul:'수',kd:'사서',ttl:'옥에서 죽을 날을 기다리는 호걸',ps:'bold',sk:['charge','levy'],home:[],bond:{'이밀':20},men:500,
      rum:'동군의 옥리가 "저 사내를 죽게 두면 백성을 구할 이가 없다"고 탄식한다는 말이 있다. 죽을 날을 받아 둔 호걸이라 한다.',
      who:'동군의 법조였다가 죽을죄를 얻어 갇혔다. 옥리 황군한이 몰래 풀어 주자 와강채에 들어 수나라를 흔든 의군의 첫 두령이 된다.',
      say:'"살려 준 은혜를 갚을 길은 하나뿐이오. 요동에 끌려가 죽는 이들을 돌려보내는 것."'}],
  s642:[
    {k:'hwangwon',nm:'고환권',age:32,role:'책사',st:[70,64,76,80,86],r:5,cul:'고구려',kd:'사서',ttl:'시해된 임금의 태자',ps:'just',sk:['envoy','virtue'],home:[],bond:{'연개소문':-60},
      rum:'연개소문이 임금을 죽이던 날 태자의 주검은 나오지 않았다 한다. 옛 도읍의 옥에 얼굴을 가린 이가 있다는 말이 돈다.',
      who:'영류왕의 태자. 두 해 전 당나라에 사신으로 다녀왔다. 아버지가 시해된 뒤의 일은 기록에 없다. (갇혔다는 것은 상상)',
      say:'"아버지의 피가 마르기도 전에 연씨의 세상이 되었습니다. 저를 데려가는 것이 두렵지 않으십니까?"'}],
  s660:[
    {k:'jomiap',nm:'조미압',age:36,role:'책사',st:[54,58,86,66,70],r:'백제',cul:'신라',kd:'사서',ttl:'좌평 집의 종이 된 첩자',ps:'sly',sk:['spy','rumor'],home:['신라'],bond:{'김유신':55,'임자':35},
      rum:'백제 좌평의 집에 종으로 묶인 신라 고을 원이 있다 한다. 그 집 일이라면 그릇 수까지 안다고 한다.',
      who:'부산현령으로 있다가 백제에 붙잡혀 좌평 임자의 종이 된 신라 사람. 김유신과 임자 사이에 몰래 말을 전했다.',
      say:'"사비성의 문이 몇 개인지, 어느 문의 빗장이 헐거운지. 무엇부터 말씀드릴까요."'},
    {k:'pung',nm:'부여풍',age:38,role:'책사',st:[68,60,70,70,80],r:'왜',cul:'백제',kd:'사서',ttl:'왜에 볼모로 간 왕자',ps:'care',sk:['envoy','navy'],home:['백제'],bond:{'귀실복신':30},men:300,
      rum:'왜의 궁에 볼모로 묶인 백제 왕자가 벌통을 치며 세월을 보낸다 한다. 나라에 일이 생기면 부르기로 되어 있다고 한다.',
      who:'의자왕의 아들. 오래 왜에 머물다가 백제가 무너진 뒤 돌아와 부흥군의 임금이 된다.',
      say:'"벌은 겨울에도 여왕을 버리지 않습니다. 사비로 갑시다."'}],
  s698:[
    {k:'heukchi',nm:'흑치상지',age:68,role:'장군',st:[92,90,78,64,88],r:65,cul:'백제',kd:'상상',ttl:'누명을 쓴 백제의 명장',ps:'just',sk:['hero','roar'],home:[],child:['흑치준'],bond:{'이다조':25},
      rum:'모반의 누명을 쓰고 목을 맨 줄 알았던 백제 출신의 대장군이 유주의 옥에 살아 있다 한다. 옥졸들이 차마 죽었다고만 적어 올렸다는 것이다.',
      who:'백제 부흥군을 이끌다 당으로 건너가 돌궐과 토번을 떨게 한 명장. 689년 주흥의 모함으로 옥에서 죽었다고 기록되었다. (살아 있다는 것은 상상)',
      say:'"두 나라를 섬겨 두 번 버림받았소. 세 번째는 내가 고르겠소."',meet:['흑치준','"준아, 상복은 이제 벗어라."']},
    {k:'gobowon',nm:'고보원',age:34,role:'책사',st:[60,54,68,74,76],r:2,cul:'고구려',kd:'사서',ttl:'보장왕의 손자',ps:'care',sk:['envoy','virtue'],home:['발해'],men:200,
      rum:'당이 고구려 유민을 달래려고 임금의 손자를 내세웠으나, 요동으로 가지 않겠다 버텨 붙들려 있다 한다.',
      who:'보장왕의 손자로 조선군왕에 봉해졌고, 698년에는 충성국왕의 이름으로 안동의 유민을 다스리라는 명을 받았으나 가지 않았다.',
      say:'"허수아비 임금 노릇은 할아버지 대에서 끝내야지요. 동쪽에서는 사람으로 대해 주시겠습니까."'}],
  s713:[
    {k:'gomungan',nm:'고문간',age:43,role:'장군',st:[82,80,70,62,76],r:'돌궐',cul:'고구려',kd:'사서',ttl:'돌궐로 간 고구려 막리지',ps:'cool',sk:['horse','inspire'],home:['발해'],men:300,
      rum:'묵철 가한의 사위가 된 고구려 막리지가 요즘은 장막 밖을 마음대로 나서지 못한다 한다. 가한이 늙어 의심이 많아졌다는 것이다.',
      who:'고구려가 무너진 뒤 무리를 이끌고 돌궐에 몸을 맡긴 막리지. 묵철 가한의 딸과 혼인했으나 뒤에 무리를 거느리고 떠났다. (갇혔다는 것은 상상)',
      say:'"막리지라 불러 주니 오랜만이오. 고구려 말을 하는 군영이라면 어디든 가겠소."'}],
  s818:[
    {k:'gwakho',nm:'곽호',age:41,role:'책사',st:[56,44,84,86,78],r:81,cul:'치청',kd:'사서',ttl:'바른말 하다 갇힌 막료',ps:'just',sk:['foresight','taxman'],home:['당'],bond:{'이공도':25},
      rum:'이사도에게 조정을 거스르지 말라 간하던 막료가 바닷가 고을 옥에 갇혔다 한다. 함께 간하던 벗은 이미 죽었다고 한다.',
      who:'치청 번진의 막료. 고목과 함께 이사도를 말리다가 고목은 죽고 그는 내주에 갇혔다. 옥에서도 비단 조각에 글을 써 형세를 알렸다.',
      say:'"고목 형의 몫까지 말하겠습니다. 듣기 싫은 말이 많을 것입니다."'}],
  s912:[
    {k:'yanggil',nm:'양길',age:56,role:'장군',st:[80,80,64,62,74],r:19,cul:'신라',kd:'사서',ttl:'북원의 옛 두령',ps:'ambit',sk:['levy','siegeDef'],home:[],bond:{'궁예':-50,'원회':30},men:500,
      rum:'궁예를 거두어 군사를 내주었다가 제 땅을 다 빼앗긴 북원의 두령이 아직 옥에 살아 있다 한다.',
      who:'북원에서 일어난 호걸. 궁예를 부하로 받아 군사를 나누어 주었으나 비뇌성에서 그에게 무너졌다. (그 뒤 갇혔다는 것은 상상)',
      say:'"그 외눈박이에게 말과 군사를 준 것이 나요. 돌려받으러 갈 때가 되었지."'},
    {k:'neungchang',nm:'능창',age:37,role:'장군',st:[76,88,66,42,64],r:28,cul:'후백제',kd:'사서',ttl:'물길의 수달',ps:'sly',sk:['navy','ambush'],home:['후백제'],bond:{'왕건':-20},men:200,
      rum:'서남해 섬들을 주름잡던 「수달」이 갈초도에서 잡힌 뒤 나주 옥에 묶여 있다 한다. 비 오는 날이면 옥졸이 쇠사슬을 하나 더 건다고 한다.',
      who:'압해도를 근거로 한 바다의 호걸. 물질이 뛰어나 수달이라 불렸다. 왕건에게 붙잡혔다. (살아 있다는 것은 상상)',
      say:'"물만 있으면 되오. 땅에서 묶인 놈이지, 바다에서 진 놈은 아니니까."'}],
  s918:[
    {k:'gungye',nm:'궁예',age:49,role:'장군',st:[88,86,74,56,72],r:18,cul:'신라',kd:'상상',ttl:'쫓겨난 미륵',ps:'ambit',sk:['roar','levy'],home:[],bond:{'왕건':-55},
      rum:'보리 이삭을 훔치다 맞아 죽었다던 외눈의 임금이 철원 깊은 옥에 살아 있다 한다. 새 임금이 차마 죽이지 못했다는 것이다.',
      who:'태봉의 임금. 왕건을 받든 장수들에게 쫓겨나 산골에서 죽었다고 기록되었다. (살아서 갇혀 있다는 것은 상상)',
      say:'"미륵은 죽었다. 여기 있는 것은 애꾸눈 중 선종뿐이니, 그래도 쓰겠는가?"',meet:['왕건','"아우님, 그 자리가 춥지는 않으신가."']}],
  s1018:[
    {k:'hagongjin',nm:'하공진',age:48,role:'장군',st:[80,82,84,72,92],r:2,cul:'고려',kd:'사서',ttl:'임금을 살리고 볼모가 된 신하',ps:'loyal',sk:['envoy','horse'],home:['고려'],bond:{'현종':60,'지채문':35,'강감찬':35},
      rum:'거란 임금을 말로 돌려세우고 대신 볼모가 된 고려 신하가 동경 옥에 살아 있다 한다. 좋은 말을 사 모아 동쪽 길목마다 세워 두었던 사람이라 한다.',
      who:'현종이 나주로 피란할 때 거란 진영에 들어가 군사를 물리게 하고 볼모로 끌려갔다. 달아날 말을 길에 늘어놓았다가 들켰고, 거란의 신하가 되기를 끝내 거부했다. (살아 있다는 것은 상상)',
      say:'"나는 고려에 두 마음을 품지 않는다 하였지요. 자, 말은 어디 있습니까. 길은 제가 압니다."'},
    {k:'haengpyeong',nm:'야율행평',age:45,role:'책사',st:[66,60,74,76,68],r:17,cul:'요',kd:'사서',ttl:'돌아가지 못한 거란 사신',ps:'cool',sk:['envoy','horse'],home:['요'],
      rum:'여섯 성을 내놓으라고 온 거란 사신이 세 해째 돌아가지 못하고 고려 도읍에 붙들려 있다 한다.',
      who:'강동의 성을 돌려 달라고 고려에 왔다가 억류된 거란의 사신. 1020년에야 돌아간다.',
      say:'"사신을 가두는 나라도, 가둔 사신을 잊은 나라도 겪어 보았소. 이제 셋째 나라를 볼 차례로군."'}],
  s1232:[
    {k:'huijong',nm:'희종',age:51,role:'책사',st:[66,52,74,74,82],r:17,cul:'고려',kd:'사서',ttl:'최씨를 치려다 쫓겨난 임금',ps:'just',sk:['virtue','talent'],home:[],bond:{'최우':-50,'이규보':20},
      rum:'최충헌을 없애려다 쫓겨난 임금이 강화 앞 섬에 스무 해째 갇혀 있다 한다. 아직도 북쪽 하늘을 보며 날짜를 센다고 한다.',
      who:'고려의 스물한째 임금. 1211년 최충헌을 죽이려다 실패해 폐위되고 섬으로 쫓겨났다.',
      say:'"그날 다락 안에서 문 하나만 더 열렸더라면…. 되었소. 오늘은 열렸으니."'}],
  s1351:[
    {k:'gwakjaheung',nm:'곽자흥',age:49,role:'장군',st:[78,82,60,56,76],r:83,cul:'홍건적',kd:'사서',ttl:'동료에게 갇힌 두령',ps:'bold',sk:['levy','roar'],home:['홍건적'],bond:{'주원장':55,'서달':25},men:500,
      rum:'홍건군 두령 하나가 동료 두령들에게 붙잡혀 토굴에 갇혔다 한다. 그 사위 되는 중 출신의 젊은이가 이를 갈고 있다고 한다.',
      who:'호주에서 일어난 홍건군의 두령이자 주원장의 장인. 다른 두령 손덕애에게 붙잡혀 갇혔다가 주원장이 구해 냈다. (기록보다 앞당긴 이야기)',
      say:'"한솥밥 먹던 놈들이 더 무섭더이다. 이 목숨, 값나가게 써 주시오."'}],
  s1388:[
    {k:'joban',nm:'조반',age:47,role:'책사',st:[68,66,80,82,74],r:17,cul:'고려',kd:'사서',ttl:'권세가의 종을 벤 밀직',ps:'just',sk:['envoy','discipline'],home:[],bond:{'최영':35,'이성계':30},
      rum:'땅을 빼앗은 염흥방의 종을 베고 그 집을 불태운 벼슬아치가 순군옥에서 모진 매를 맞고도 "도적을 벤 것"이라 외친다 한다.',
      who:'권세가 염흥방의 종이 땅을 빼앗고 욕보이자 베어 버리고 옥에 갇힌 밀직부사. 이 일로 임견미·염흥방 무리가 쓰러진다. 어려서 원나라 말을 익혀 사신으로도 이름났다.',
      say:'"예닐곱 탐욕한 재상이 온 나라에 종을 풀어 놓았기에, 그 하나를 베었을 뿐입니다."'}],
  s1392:[
    {k:'isaek',nm:'이색',age:64,role:'책사',st:[42,24,95,90,90],r:28,cul:'조선',kd:'사서',ttl:'유배된 고려의 큰 스승',ps:'just',sk:['talent','foresight'],home:[],bond:{'정도전':-10,'권근':50,'이성계':15},
      rum:'새 나라의 벼슬아치 절반을 가르친 늙은 스승이 남쪽 바닷가에 묶여 있다 한다. 제자들이 차마 이름을 입에 올리지 못한다고 한다.',
      who:'고려 말 성균관을 다시 일으킨 목은 선생. 정몽주·정도전·권근이 모두 그의 문하에서 나왔다. 새 왕조를 따르지 않아 장흥으로 유배되었다.',
      say:'"망한 나라의 늙은이가 갈 곳이 어디 있겠나. 허나 배우려는 이가 있다면 붓은 다시 들겠네."'},
    {k:'wangyo',nm:'왕요',age:47,role:'책사',st:[52,46,68,72,72],r:20,cul:'조선',kd:'사서',ttl:'고려의 마지막 임금',ps:'care',sk:['virtue','envoy'],home:[],bond:{'이성계':-35,'정도전':-35},men:200,
      rum:'옥새를 내주고 물러난 고려의 마지막 임금이 동해 바닷가에 갇혀 산다 한다. 옛 신하들이 밤마다 담 밖에서 절을 하고 간다고 한다.',
      who:'고려의 마지막 임금 공양왕. 이성계에게 자리를 내주고 원주를 거쳐 동해안으로 쫓겨났다.',
      say:'"평생 임금 되기를 바란 적이 없었소. 이번에는 내 발로 문을 나서 보겠소."'}],
  s1419:[
    {k:'isukbeon',nm:'이숙번',age:46,role:'장군',st:[82,84,72,62,62],r:37,cul:'조선',kd:'사서',ttl:'쫓겨난 정사의 공신',ps:'bold',sk:['charge','roar'],home:['조선'],bond:{'태종':20,'세종':10},men:200,
      rum:'왕자의 난에 군사를 몰고 온 공신이 교만하다 하여 함양 땅에 묶여 있다 한다. 상왕이 살아 있는 동안은 풀지 말라 하였다고 한다.',
      who:'안산군수로서 이방원의 거사에 군사를 이끌고 온 일등 공신. 공을 믿고 거만하다가 1417년 함양으로 쫓겨났다.',
      say:'"내 입이 방정이었소. 허나 칼은 아직 방정맞지 않으니 시켜 보시오."'}],
  s1592:[
    {k:'gimyeomul',nm:'김여물',age:44,role:'장군',st:[82,82,82,68,78],r:21,cul:'조선',kd:'사서',ttl:'의금부에 갇힌 의주목사',ps:'just',sk:['tactics','siegeDef'],home:['조선'],bond:{'신립':40,'유성룡':30,'정철':20},
      rum:'문무를 다 갖췄다는 의주목사가 당파 싸움에 휘말려 의금부에 갇혀 있다 한다. 유성룡이 여러 번 아깝다 하였다는 것이다.',
      who:'정철의 무리로 몰려 의금부에 갇힌 장원급제 출신의 무장. 난리가 나자 풀려나 신립을 따라갔고, 새재를 지키자고 간했으나 탄금대에서 함께 싸우다 죽었다.',
      say:'"적은 수로 많은 적을 막으려면 험한 고개를 버려서는 안 됩니다. 이번에는 꼭 들어 주십시오."'}]};
for(const L of Object.values(HIDDEN))for(const d of L){if(!HIST_PERSONA[d.nm])HIST_PERSONA[d.nm]=d.ps;if(!SKILL_BY_NAME[d.nm]&&d.sk.every(x=>SKILLS[x]))SKILL_BY_NAME[d.nm]=d.sk;}
Object.assign(HIST_FATHER,{'고주몽':'해모수','고운':'고발','흑치준':'흑치상지','해익':'모본왕','고환권':'영류왕'});
for(const s of SCENARIOS){const L=HIDDEN[s.id];if(L&&s.desc&&!s.desc.includes('🗝'))s.desc+=` 🗝 어느 고을의 옥에 이름난 이가 갇혀 있다는 소문도 돈다.`;}

/* ---------- 바탕 ---------- */
const hidEnd=s=>String(s||'').replace(/\s*\([^)]*\)\s*$/,'').slice(-1)||'이';
const hidDef=k=>{for(const s in HIDDEN)for(const d of HIDDEN[s])if(d.k===k)return d;return null;};
const hidYear=k=>{for(const s in HIDDEN)if(HIDDEN[s].some(d=>d.k===k))return (SCENARIOS.find(x=>x.id===s)||{}).year;return G.year;};
const hidAge=k=>hidDef(k).age+Math.max(0,G.year-hidYear(k));
const hidKn=(h,n)=>(h&&h.kn&&h.kn[n||G.player])||0;
const hidJail=()=>Object.entries((G&&G.hid)||{}).filter(([k,h])=>h.s==='jail'&&hidDef(k)&&R(h.r));
const hidHere=rid=>hidJail().filter(([,h])=>h.r===rid);
const hidWhere=h=>R(h.r)?R(h.r).displayName:'?';
const hidBy=h=>h.by==='중립'?'그 고을 호족들':nationName(h.by)||h.by;
// 옥에 있는 동안 화면과 셈에만 쓰는 사람 (인물 목록에는 없다)
function hidO(k){const d=hidDef(k),h=G.hid[k];return {id:null,name:d.nm,historicalName:d.nm,role:d.role,fem:!!d.fem,age:hidAge(k),nation:NATIONS[d.cul]?d.cul:G.player,sprite:h.sp,stats:{lead:d.st[0],war:d.st[1],int:d.st[2],pol:d.st[3],cha:d.st[4]},status:'captive',captor:h.by,location:h.r,king:false,famous:true,capMonths:0,skills:d.sk.slice()};}
const hidStat=k=>{const s=hidDef(k).st;return `통${s[0]} 무${s[1]} 지${s[2]} 정${s[3]} 매${s[4]}`;};
function hidInit(){const L=HIDDEN[G.scenario];if(!L||G.hid)return;G.hid={};for(const d of L){if(G.officers.some(o=>(o.historicalName||o.name)===d.nm||o.name===d.nm)||(G.ronin||[]).some(p=>p.name===d.nm))continue;
  const r=typeof d.r==='number'?R(d.r):capOf(d.r)||null;if(!r)continue;let sp=null;try{sp=spriteFor(NATIONS[d.cul]?d.cul:r.owner,d.role,!!d.fem);}catch(e){}G.hid[d.k]={s:'jail',r:r.id,by:r.owner,kn:{},sp};}}
{const _ng=newGame;newGame=function(){const r=_ng.apply(this,arguments);try{hidInit();}catch(e){console.error(e);}return r;};}

/* ---------- 알아내기 ---------- */
function hidTell(k,n,lv){const h=G.hid[k],d=hidDef(k);if(!h||h.s!=='jail'||hidKn(h,n)>=lv)return false;h.kn[n]=lv;
  const s=lv===1?`🗝 옥에 갇힌 이의 소문이 돈다. ${d.rum} (${hidBy(h)}의 옥)`:`🗝 소문의 주인을 알아냈다. ${cJo(d.nm,'이','가')} ${hidBy(h)}의 ${hidWhere(h)} 옥에 갇혀 있다 (${d.ttl}).`;
  logTo(n,s,'big');if(!MPX.on&&n===G.player){G.pending=G.pending||[];G.pending=G.pending.filter(e=>!(e.late==='hid'&&e.k===k));G.pending.push({kind:'match',late:'hid',k,lv});}return true;}
LATE_ASK.hid=async ev=>{const h=G.hid&&G.hid[ev.k];if(!h)return;if(ev.free)return hidFreed(ev.k,ev.free);if(h.s!=='jail')return;const d=hidDef(ev.k);
  if(ev.lv===1)await ask('🗝 옥에 갇힌 이의 소문',`<p style="font-size:16px">${esc(d.rum)}</p><p><b>${esc(hidBy(h))}</b>의 어느 고을 옥이라고 합니다.</p><p class="small muted">그 나라의 고을에 첩보를 보내거나 숨어들고, 주막에서 술을 사며 소문을 더 모으면 갇힌 고을을 알 수 있습니다. 시간이 지나면 저절로 알려지기도 합니다.</p>`,[{label:'기억해 둔다',value:1,cls:'primary'}]);
  else{const v=await ask('🗝 갇힌 곳을 알아냈다',`${hidHead(ev.k)}<p>${esc(d.who)}</p><p><b>${esc(hidBy(h))}</b>의 <b>${esc(hidWhere(h))}</b> 옥에 갇혀 있습니다.</p>${hidHow(h)}`,[{label:'🗺 그 고을 보기',value:2},{label:'기억해 둔다',value:1,cls:'primary'}]);if(v===2)hidMap(h.r);}};
const hidHow=h=>R(h.r).owner===G.player?'<p class="small muted">우리 땅의 옥입니다. 그 고을 감옥에 직접 가서 풀어 주고 함께하기를 권할 수 있습니다.</p>':'<p class="small muted">그 고을이나 이웃 고을에서 <b>잠입</b>해 직접 구하거나, 인물에게 <b>구출 계략</b>을 맡기거나, 그 고을을 <b>함락</b>하면 우리 사람이 됩니다.</p>';
const hidHead=k=>{const d=hidDef(k);return `<div class="nd-head">${portraitHTML(hidO(k),72)}<div><b style="font-size:17px">${esc(d.nm)}</b> <span class="tag gold">${esc(d.ttl)}</span><br><small>${d.role} · ${hidAge(k)}세 · ${hidStat(k)}</small><br><small class="muted">특기 ${d.sk.map(x=>SKILLS[x].icon+SKILLS[x].name).join(' · ')} · 바탕: ${d.kd}</small></div></div>`;};
function hidMap(id){try{if(UI.screen!=='strategy')enterStrategy();townFocus(id);}catch(e){console.error(e);}}
function hidMonthly(){if(!G.hid)hidInit();for(const [k,h] of hidJail()){const d=hidDef(k),own=R(h.r).owner,age=hidAge(k);
  if(age>=74&&Math.random()<.012*(age-72)){h.s='dead';for(const n in h.kn)logTo(n,`🕯 ${hidWhere(h)}의 옥에 갇혀 있던 ${cJo(d.nm,'이','가')} 끝내 풀려나지 못하고 숨을 거두었다는 소문이 들려왔다.`,'war');continue;}
  if(own!==h.by){if(isHuman(own)){hidFree(k,own,'siege');continue;}if(realNation(own)&&(d.home||[]).includes(own)){hidFree(k,own,'siege');continue;}h.by=own;}
  for(const n of NATION_IDS.filter(n=>isHuman(n)&&G.nations[n]&&G.nations[n].alive)){const kn=hidKn(h,n),fit=(d.home||[]).includes(n);h.w=h.w||{};h.w[n]=(h.w[n]||0)+1;const w=h.w[n];
    if(n===own){if(kn<2&&w>=2&&Math.random()<.35)hidTell(k,n,2);continue;}
    if(!kn){if(w>=(fit?6:14)||w>=2&&Math.random()<(fit?.22:.09))hidTell(k,n,1),h.w[n]=0;}
    else if(kn===1&&(w>=(fit?10:16)||w>=2&&Math.random()<.07))hidTell(k,n,2);}}}
{const _ev=events;events=function(){const r=_ev.apply(this,arguments);if(worldPass())try{hidMonthly();}catch(e){console.error(e);}return r;};}
// 첩보 · 잠입 · 술자리
{const _sp=spy;spy=function(n,a,id){const r=_sp.apply(this,arguments);if(r.ok&&n===G.player)for(const [k,h] of hidHere(id))if(hidKn(h)<2){h.kn[n]=2;r.msg+=` 옥에 ${hidDef(k).ttl} ${cJo(hidDef(k).nm,'이','가')} 갇혀 있다는 것도 알아냈다!`;}return r;};
  const _in=infiltrate;infiltrate=function(id){const r=_in.apply(this,arguments);if(r.ok)for(const [k,h] of hidHere(id))if(hidKn(h)<2){h.kn[G.player]=2;r.msg+=` 옥 쪽에서 낯선 이름이 들린다 — ${hidDef(k).ttl} ${cJo(hidDef(k).nm,'이','가')} 갇혀 있다!`;}return r;};
  const _rd=rumDrink;rumDrink=function(rid){const me=meOf(),was=me&&me.rumB,r=_rd.apply(this,arguments);if(me&&me.rumB===G.turn&&was!==G.turn&&Math.random()<.4){const L=hidJail().filter(([,h])=>hidKn(h)<2&&R(h.r).owner!==G.player).sort((a,b)=>hidKn(b[1])-hidKn(a[1])||hopsBetween(rid,a[1].r)-hopsBetween(rid,b[1].r))[0];
    if(L){const [k,h]=L,d=hidDef(k),lv=hidKn(h)+1;h.kn[G.player]=lv;const s=lv===1?`${d.rum} (${hidBy(h)}의 옥)`:`${cJo(d.nm,'이','가')} ${hidWhere(h)} 옥에 갇혀 있다고 한다.`;heardAdd({src:'cup',c:'tal',i:'🗝',s,at:rid,...(lv===2?{to:h.r}:{})});toast('🗝 '+s,7000);refreshAll();}}return r;};}

/* ---------- 풀려나다 ---------- */
function hidFree(k,n,how,by){const h=G.hid[k],d=hidDef(k),p=hidO(k),N=G.nations[n],cap=capOf(n);const loc=how==='siege'?h.r:cap&&!N.wander?cap.id:(by&&by.location)||(meOf()||{}).location||h.r;h.s='free';h.n=n;h.t=G.turn;h.how=how;
  const o=newOfficer(n,{name:d.nm,role:d.role,stats:{...p.stats},age:p.age,fem:!!d.fem,sprite:h.sp,loyalty:(d.home||[]).includes(n)?98:86,location:loc,famous:true});o.historicalName=d.nm;o.skills=d.sk.slice();o.hidK=k;
  if(!N.wander){const rs=ranksOf(n);if(rs&&rs.length)o.rank=rs[Math.min(rs.length-1,3)].id;}
  for(const c of d.child||[]){const x=eraFind(c);if(!x)continue;linkKin(o,x);addBond(o,x,60);o.children=o.children||[];if(!o.children.some(q=>q.id===x.id))o.children.push({name:x.name,born:G.year-x.age,fem:isF(x),role:x.king?'왕자':'장군',joined:true,id:x.id});}
  for(const [nm,v] of Object.entries(d.bond||{})){const x=eraFind(nm);if(x)v>0?addBond(o,x,v):addFeud(o,x,-v);}
  if(k==='haemosu'||k==='yuhwa'){const x=eraFind(k==='haemosu'?'유화':'해모수');if(x&&!o.spouse&&!x.spouse){o.spouse={name:x.name,kind:'match',from:x.id};x.spouse={name:o.name,kind:'match',from:o.id};linkKin(o,x);}}
  if(by&&by!==o)addBond(by,o,35);const k0=kingOf(n);if(k0&&k0!==by)addBond(k0,o,12);
  if(d.men){if(N.wander){N.band=N.band||{};for(const [t,v] of Object.entries(splitTroops(n,d.men)))N.band[t]=(N.band[t]||0)+v;}else{const r=R(loc);if(r&&r.owner===n)r.troops=addTroopsN(r,n,d.men);}}
  if(how==='me'||how==='plot'){if(G.nations[h.by]&&h.by!=='중립'&&h.by!==n)G.nations[h.by].relations[n]=clampN((G.nations[h.by].relations[n]||0)-10,-100,100);}
  const m=`🗝 ${d.ttl} ${cJo(d.nm,'이','가')} ${how==='siege'?`함락된 ${hidWhere(h)}의 옥에서 풀려나`:how==='pardon'?`${hidWhere(h)}의 옥에서 풀려나`:`${hidWhere(h)}의 옥에서 구출되어`} ${nationName(n)}에 몸을 맡겼다.${d.men?` 옛 부하 ${fmt(d.men)}명도 모여들었다.`:''}`;
  if(how==='siege'){for(const x of new Set([n,...Object.keys(h.kn)]))logTo(x,m,'big');if(!MPX.on&&n===G.player){G.pending=G.pending||[];G.pending.push({kind:'match',late:'hid',k,free:o.id});}}else logMsg(m,'big');
  return o;}
async function hidFreed(k,id){const d=hidDef(k),o=OFF(id),h=G.hid[k];if(!o)return;const mt=d.meet&&eraFind(d.meet[0]),near=mt&&mt.nation===o.nation;if(typeof sfx==='function')sfx('fanfare');
  await ask('🗝 옥문이 열리다',`${hidHead(k)}<p style="font-size:16px">${esc(d.say)}</p>${near?`<p><b>${esc(mt.name)}</b>${josaFit(hidEnd(mt.name),'을(를)')} 만나서 ${esc(d.meet[1])}</p>`:''}<p><b>${esc(o.name)}</b>${josaFit(hidEnd(o.name),'이(가)')} 우리와 함께합니다. 📍 ${esc(R(o.location).displayName)}${d.men?` · 옛 부하 ${fmt(d.men)}명`:''}</p>`,[{label:'함께 가자',value:1,cls:'primary'}]);refreshAll();}

/* ---------- 구하기: 잠입 · 계략 ---------- */
const hidOdds=(e,k,direct,inf)=>clampN(rescueOdds(e,hidO(k),direct,inf)-.06+((hidDef(k).child||[]).includes(e.historicalName||e.name)?.12:0)-(direct?0:hopsBetween(e.location,G.hid[k].r)*.03),.05,.8);
function hidRescue(k){const h=G.hid[k],inf=infilOf(),me=meOf(),N=G.nations[G.player];if(!inf)return {ok:false,msg:'성안에 있지 않습니다'};if(!h||h.s!=='jail'||h.r!==inf.r)return {ok:false,msg:'그 사람은 여기 갇혀 있지 않습니다'};
  const apc=apOf('rescue');if(N.ap<apc)return {ok:false,msg:`행동력이 ${apc} 필요합니다`};N.ap-=apc;gainExp(me,2,'war');const r=R(h.r),d=hidDef(k);
  if(Math.random()<hidOdds(me,k,true,inf)){const o=hidFree(k,G.player,'me',me);me.infil=null;addMerit(me,8);return {ok:true,id:o.id,msg:`🗝 옥문을 부수고 ${cJo(d.nm,'을','를')} 구해 성을 빠져나왔다!`};}
  inf.alert+=2;let msg=`${cJo(d.nm,'이','가')} 갇힌 옥까지 다가갔지만 경비가 삼엄해 물러났다.`;if(Math.random()<Math.min(.85,infilRisk(r,inf)*1.4))msg+=' 그러나 '+infCaught(r,1.5);return {ok:false,msg};}
async function hidRescueDo(k){const r=hidRescue(k);if(!r.ok){toast(r.msg,4500);logMsg(r.msg,'war');actSfx('fail');}refreshAll();if(r.ok)await hidFreed(k,r.id);}
function hidPlot(eid,k){const e=OFF(eid),h=G.hid[k],N=G.nations[G.player];if(!h||h.s!=='jail')return {ok:false,msg:'구할 사람이 없습니다'};const r=R(h.r),d=hidDef(k),apc=apOf('rescue');if(usesAP(G.player)&&N.ap<apc)return {ok:false,msg:`행동력이 ${apc} 필요합니다`};const p=e?hidOdds(e,k,false):0,err=plotPay(G.player,e,100);if(err)return {ok:false,msg:err};if(usesAP(G.player))N.ap-=apc-1;
  if(Math.random()<p){const o=hidFree(k,G.player,'plot',e);addMerit(e,6);return {ok:true,id:o.id,msg:`🗝 ${cJo(e.name,'이','가')} ${hidWhere(h)}에 숨어들어 ${cJo(d.nm,'을','를')} 구해 왔다!`};}
  return {ok:false,said:true,msg:`${cJo(e.name,'이','가')} ${d.nm} 구출에 실패했다.`+plotCaught(G.player,e,r.owner,.5)};}
{const _ic=infilCapHTML;infilCapHTML=function(r){const h0=_ic.apply(this,arguments),L=hidHere(r.id);if(!L.length)return h0;const N=G.nations[G.player],me=meOf(),inf=infilOf(),ap=apOf('rescue');
  return h0+`<div class="small muted" style="margin-top:6px">🗝 깊은 옥에 갇힌 이 — 구출 (행동력 ${ap})</div><div class="infil-people">${L.map(([k])=>`<div class="ip-row hid-row"><span class="ip-who">${portraitHTML(hidO(k),38)}<span><b>${esc(hidDef(k).nm)}</b> <span class="tag gold">${esc(hidDef(k).ttl)}</span><br><small class="muted">${hidDef(k).role} · ${hidAge(k)}세 · ${hidStat(k)}</small></span></span><span class="ip-acts"><button class="small primary" ${N.ap<ap?'disabled title="행동력이 부족합니다"':''} onclick="hidRescueDo('${k}')">🗝 구출 ${Math.round(hidOdds(me,k,true,inf)*100)}%</button></span></div>`).join('')}</div>`;};}
{const _pd=plotDialog;plotDialog=function(target){_pd.apply(this,arguments);const L=hidHere(target).filter(([,h])=>hidKn(h)>=2),box=document.querySelector('#modal-box');if(!L.length||!box||!$('pl-ag'))return;
  const d=document.createElement('div');d.className='cmd';d.innerHTML=`<h4>🗝 옥에 갇힌 이 구출 <span class="small muted">금전 100 · 행동력 ${apOf('rescue')}</span></h4><p>위에서 고른 인물을 보내 옥에서 빼내 옵니다. 실패하면 붙잡힐 수 있습니다.</p>${L.map(([k])=>`<div class="line" style="gap:8px;margin-top:4px">${portraitHTML(hidO(k),36)}<span><b>${esc(hidDef(k).nm)}</b> <small class="muted">${esc(hidDef(k).ttl)}</small></span><span class="small" data-hp0="${k}"></span><button class="primary" data-hgo="${k}">구출 보내기</button></div>`).join('')}`;
  box.insertBefore(d,box.querySelector('.modal-btns'));const upd=()=>{const e=OFF(+$('pl-ag').value);d.querySelectorAll('[data-hp0]').forEach(s=>s.textContent=e?`성공 가능성 ${Math.round(hidOdds(e,s.dataset.hp0,false)*100)}%`:'');};$('pl-ag').addEventListener('change',upd);upd();
  d.querySelectorAll('[data-hgo]').forEach(b=>b.onclick=async()=>{const k=b.dataset.hgo,res=hidPlot(+$('pl-ag').value,k);if(!res.ok&&!res.said)return toast(res.msg,3500);if(!res.ok){logMsg(`계략(${R(target).displayName}): ${res.msg}`,'war');toast(res.msg,4500);}closeModal();refreshAll();if(res.ok)await hidFreed(k,res.id);});};}
// 고른 고을 칸과 잠입·계략 창에 알려 준다
const hidLine=id=>hidHere(id).filter(([,h])=>hidKn(h)>=2).map(([k])=>`<div class="hid-line">🗝 이 고을 옥에 <b>${esc(hidDef(k).ttl)} ${esc(hidDef(k).nm)}</b>${josaFit(hidEnd(hidDef(k).nm),'이(가)')} 갇혀 있습니다</div>`).join('');
{const _ih=infilHTML;infilHTML=function(id){const h=_ih.apply(this,arguments);return h?hidLine(id)+h:h;};
  const _im=infilMenu;infilMenu=function(id){const r=_im.apply(this,arguments),s=hidLine(id),b=document.querySelector('#modal-box .ifm-sec');if(s&&b)b.insertAdjacentHTML('beforebegin',s);return r;};}

/* ---------- 우리 나라 감옥: 풀어 주고 권하기 ---------- */
const hidHireP=k=>{const me=meOf(),d=hidDef(k);return clampN(.3+ST(me,'cha')/260+((d.home||[]).includes(G.player)?.15:0)-(isKing()||isRuler(G.hid[k].r)?0:.2),.1,.85);};
function hidHireWhy(k){const h=G.hid[k],me=meOf();if(!me||me.status!=='active'||me.travel||me.marching||me.location!==h.r)return '이 감옥에 직접 와야 합니다';if(h.ask===G.turn)return '이번 달에는 이미 권했습니다';if(G.nations[G.player].ap<1)return '행동력이 부족합니다';return '';}
async function hidHireDo(k){const w=hidHireWhy(k);if(w)return toast(w);const h=G.hid[k],d=hidDef(k),me=meOf(),p=hidHireP(k);G.nations[G.player].ap--;h.ask=G.turn;
  if(Math.random()<p){const o=hidFree(k,G.player,'pardon',me);refreshAll();await hidFreed(k,o.id);if(UI.screen==='region')renderPlace();return;}
  const m=isKing()||isRuler(h.r)?`${cJo(d.nm,'이','가')} 말없이 고개를 저었다. 가둔 나라를 섬기기에는 아직 마음이 풀리지 않은 듯하다.`:`${cJo(d.nm,'을','를')} 풀어 주자고 청했으나 윗사람이 받아들이지 않았다.`;toast(m,4500);logMsg(m,'event');refreshAll();if(UI.screen==='region')renderPlace();}
{const _ph=prisonHTML;prisonHTML=function(r){const h0=_ph.apply(this,arguments);if(!r||r.owner!==G.player)return h0;const L=hidHere(r.id);if(!L.length)return h0;for(const [,h] of L)if(hidKn(h)<2)h.kn[G.player]=2;
  const inmates=L.map(([k])=>{const w=hidHireWhy(k);return `<div class="cmd hid-cell">${hidHead(k)}<p class="small">${esc(hidDef(k).who)}</p><div class="line"><button class="primary" ${w?`disabled title="${esc(w)}"`:''} onclick="hidHireDo('${k}')">🕊 풀어 주고 함께하자고 권한다 · 행동력 1 · 가능성 ${Math.round(hidHireP(k)*100)}%</button>${w?`<small class="muted">${esc(w)}</small>`:''}</div></div>`;}).join('');
  return h0+fold('prison-hidden',`🗝 깊은 옥의 죄수 ${L.length}명`,inmates,false);};}

/* ============================================================================
   감옥에서의 자결
   ============================================================================ */
const jailCan=()=>{const me=G&&meOf();return !!(me&&me.status==='captive'&&!B&&!G.over&&!G.pendingHeir&&!(MP.on&&MP.phase!=='act')&&!UI.monthRun);};
// 이어 갈 사람: 새 왕 · 피붙이 · 가까운 이 · 우리 나라 사람 / 다른 나라 사람
function jailHeirs(dead,other){const ok=o=>o.status==='active'&&o.id!==dead.id&&!isMeAny(o.id);const pw=o=>ST(o,'lead')+ST(o,'war')+ST(o,'int')+ST(o,'pol')+ST(o,'cha');
  if(!other){const kin=new Set(kinOf(dead));return G.officers.filter(o=>ok(o)&&o.nation===G.player).sort((a,b)=>(b.king?1:0)-(a.king?1:0)||kin.has(b)-kin.has(a)||bondOf(dead,b)-bondOf(dead,a)||pw(b)-pw(a)).slice(0,24);}
  const by={};for(const o of G.officers.filter(o=>ok(o)&&o.nation!==G.player&&realNation(o.nation)).sort((a,b)=>(b.king?1:0)-(a.king?1:0)||(b.famous?1:0)-(a.famous?1:0)||pw(b)-pw(a)))(by[o.nation]=by[o.nation]||[]).length<4&&by[o.nation].push(o);return Object.values(by).flat();}
async function jailEndAsk(){const me=meOf();if(!jailCan())return toast('지금은 할 수 없습니다');clearInterval(UI.stuckT);UI.stuckT=null;{const b=$('stuck-bar');if(b)b.remove();}const by=me.captor==='중립'?'호족들':nationName(me.captor)||me.captor,wd=G.nations[G.player].wander;
  const v=await ask('⛓ 옥중의 결심',`<div class="nd-head">${portraitHTML(me,64)}<div><b>${esc(me.name)}</b><br><small class="muted">${esc(by)}의 ${esc(R(me.location)?R(me.location).displayName:'')} 옥 · ${(me.capMonths||0)+1}달째</small></div></div>
    <p>적의 손에 욕을 보느니 스스로 삶을 마치려 합니다. <b>${esc(me.name)}</b>${josaFit(hidEnd(me.name),'은(는)')} 세상을 떠나고, <b>다른 인물을 골라 이어서 플레이</b>합니다.</p>
    <p class="small muted">${me.king&&!wd?'왕위는 자식이나 가까운 이가 잇습니다. ':''}피붙이들은 ${esc(by)}에 원한을 품습니다. 지니고 있던 것과 쌓은 명성은 이어지지 않으며, <b>되돌릴 수 없습니다.</b></p>`,[{label:'견디며 때를 기다린다',value:0,cls:'primary'},{label:'자결한다',value:1,cls:'danger'}]);
  if(v)await jailEnd();else refreshAll();}
function jailDie(){const me=meOf(),by=me.captor,wd=G.nations[G.player].wander;G.pendingCapture=null;if(me.oms)me.oms=me.oms.filter(x=>!(OMENS[x.n].m&&OMENS[x.n].m.ward));/* 스스로 택한 죽음은 부적도 막지 않는다 */const wasKing=me.king;if(wd)me.king=false;
  kill(me,`${by==='중립'?'호족들':nationName(by)||by}의 옥에서 스스로 목숨을 끊었다`,G.nations[by]&&by!=='중립'?by:null);me.status='dead';G.captives=(G.captives||[]).filter(x=>x!==me.id);G.newCaptives=(G.newCaptives||[]).filter(x=>x!==me.id);
  const A=G.nations[by];if(A&&by!=='중립'&&A.relations)A.relations[G.player]=clampN((A.relations[G.player]||0)-8,-100,100);G.deadMe=me.id;G.me=me.id;G.capWarn=false;return {me,wasKing};}
async function jailEnd(){if(!jailCan())return;const {me,wasKing}=jailDie();{const b=$('cap-bar');if(b)b.remove();}if(typeof sfx==='function')sfx('lose');
  let other=false;for(;;){const own=jailHeirs(me,false),L=other||!own.length?jailHeirs(me,true):own;if(!own.length)other=true;if(!L.length){checkEnd();refreshAll();return;}G.pendingHeir=own.length?own.map(o=>o.id):null;const kin=new Set(kinOf(me));
    const v=await new Promise(res=>modal(`<h2>🕯 ${esc(me.name)}의 죽음</h2><p>${esc(me.name)}${josaFit(hidEnd(me.name),'이(가)')} 옥에서 스스로 목숨을 끊었습니다. 이어서 플레이할 인물을 고르세요.</p>
      <div class="line jl-tabs" style="gap:6px;margin-bottom:6px">${own.length?`<button class="small${other?'':' primary'}" data-jo="0">${isWander()?'우리 무리':'우리 나라'} 인물 ${own.length}명</button>`:''}<button class="small${other?' primary':''}" data-jo="1">다른 나라 인물</button></div>
      <div class="bp-grid jl-list">${L.map(o=>`<button class="bp-off${kin.has(o)?' self':''}" data-heir="${o.id}">${portraitHTML(o,44)}<span class="bp-txt"><span class="bp-name">${esc(o.name)} <small class="muted">${other?esc(nationName(o.nation)||o.nation)+' · ':''}${o.king?'왕':o.role} · ${o.age}세</small></span><span class="bp-meta">${other?'':o.king?(wasKing?'👑 새 왕 · ':'👑 임금 · '):kin.has(o)?'🩸 피붙이 · ':bondOf(me,o)>0?'🤝 친밀 '+Math.round(bondOf(me,o))+' · ':''}통${ST(o,'lead')} 무${ST(o,'war')} 지${ST(o,'int')} 정${ST(o,'pol')} 매${ST(o,'cha')}</span></span></button>`).join('')}</div>
      <div class="modal-btns"><button data-jend>여기서 끝내기</button></div>`,box=>{box.querySelectorAll('[data-heir]').forEach(b=>b.onclick=()=>res(+b.dataset.heir));box.querySelectorAll('[data-jo]').forEach(b=>b.onclick=()=>res(b.dataset.jo==='1'?'other':'own'));box.querySelector('[data-jend]').onclick=()=>res('end');}));
    if(v==='other'){other=true;continue;}if(v==='own'){other=false;continue;}closeModal();
    if(v==='end'){G.pendingHeir=null;G.over={win:false,msg:`${me.name}의 이야기는 여기서 끝납니다.`};modal(`<h2>🕯 이야기의 끝</h2><p style="font-size:16.5px">${esc(G.over.msg)}</p><p class="muted">${yrT(G.year)}년 ${G.month}월</p><div class="modal-btns"><button class="primary" onclick="location.reload()">처음 화면으로</button></div>`);return;}
    jailTake(v);return;}}
function jailTake(id){const o=OFF(id),old=G.player,ON=G.nations[old];if(!o)return;const mv=o.nation!==old;
  if(mv){if(ON&&ON.wander&&!mpSeatsLeft(old)){for(const m of officersOf(old)){m.status='ronin';G.ronin.push({name:m.name,role:m.role,base:'백제',location:m.location,stats:m.stats,age:m.age,sprite:m.sprite});}ON.alive=false;}
    G.player=o.nation;bindNation(o.nation);G.order=null;G.favor=50;G.pending=[];G.newCaptives=[];}
  takeOverAs(id);if(mv){const t0=`${G.year}.${G.month}`;G.log=G.log.filter(l=>!(l.t===t0&&/뜻을 이어/.test(l.s)&&l.s.includes(o.name)));logMsg(`🕯 이제 ${nationName(o.nation)||o.nation}의 ${cJo(o.name,'으로','로')} 이야기를 이어 간다.`,'big');refillAP(G.player);}if(typeof MV!=='undefined')MV.overlayKey='';toast(`${cJo(o.name,'으로','로')} 이어서 플레이합니다`,4000);enterStrategy();refreshAll();if(!MP.on&&typeof saveGame==='function')try{saveGame('auto');}catch(e){}}
const mpSeatsLeft=n=>MP.on&&mpSeatsOf(n).some(i=>i!==MP_CUR);
const jailBtn=()=>jailCan()?`<button class="danger jail-end" onclick="jailEndAsk()">🕯 자결한다</button>`:'';
{const _sc=stuckCardHTML;stuckCardHTML=function(me){const h=_sc.apply(this,arguments);return h&&me&&me.status==='captive'&&me.id===G.me?h.replace(/<\/div>$/,` ${jailBtn()}</div>`):h;};
  const _st=stuckCheck;stuckCheck=function(){const r=_st.apply(this,arguments),b=$('stuck-bar');if(b&&!b.querySelector('.jail-end')&&jailCan())b.querySelector('.sb-btns').insertAdjacentHTML('afterbegin',jailBtn());capBar();return r;};}
// 나라에 속한 내가 사로잡혔을 때: 화면 아래에 늘 보이는 칸
function capBar(){let b=$('cap-bar');const me=G&&meOf(),on=G&&!G.over&&me&&me.status==='captive'&&!isWander()&&UI.screen!=='title'&&UI.screen!=='battle';if(!on){if(b)b.remove();return;}if(!b){b=document.createElement('div');b.id='cap-bar';document.body.appendChild(b);}
  const c=ransomCost(me);b.innerHTML=`<span><b>${esc(stuckWhy(me))}</b><small>${esc(R(me.location)?R(me.location).displayName:'')} 옥 · 상대가 달마다 풀어 주기·등용 제안·처형 가운데 하나를 정합니다</small></span><button class="primary" ${me.ransomT===G.turn?'disabled title="이번 달에는 이미 제안했습니다"':''} onclick="ransomUI()">💰 몸값 ${fmt(c)}</button>${jailBtn()}`;}
