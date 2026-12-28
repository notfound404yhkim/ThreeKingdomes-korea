/* 시대별 인물 초상화 */
(() => {
  const packs = [{"key":"위","people":[{"role":"장수","fem":false,"aliases":["관구검"],"files":{"젊은":"중국/위/관구검/젊은.png","중년":"중국/위/관구검/중년.png","노년":"중국/위/관구검/노년.png"}},{"role":"여성 사절","fem":true,"aliases":[],"files":{"젊은":"중국/위/위나라_여성사절/젊은.png","중년":"중국/위/위나라_여성사절/중년.png","노년":"중국/위/위나라_여성사절/노년.png"}}]},{"key":"당","people":[{"role":"군주","fem":true,"aliases":["측천무후","무측천"],"files":{"젊은":"중국/당/측천무후/젊은.png","중년":"중국/당/측천무후/중년.png","노년":"중국/당/측천무후/노년.png"}},{"role":"장수","fem":false,"aliases":["설인귀","설례"],"files":{"젊은":"중국/당/설인귀/젊은.png","중년":"중국/당/설인귀/중년.png","노년":"중국/당/설인귀/노년.png"}}]},{"key":"송","people":[{"role":"군주","fem":false,"aliases":["송 진종","송_진종","조항"],"files":{"젊은":"중국/송/송_진종/젊은.png","중년":"중국/송/송_진종/중년.png","노년":"중국/송/송_진종/노년.png"}},{"role":"여성 사절","fem":true,"aliases":[],"files":{"젊은":"중국/송/송나라_여성사절/젊은.png","중년":"중국/송/송나라_여성사절/중년.png","노년":"중국/송/송나라_여성사절/노년.png"}}]},{"key":"명","people":[{"role":"군주","fem":false,"aliases":["홍무제","주원장","명 태조"],"files":{"젊은":"중국/명/홍무제/젊은.png","중년":"중국/명/홍무제/중년.png","노년":"중국/명/홍무제/노년.png"}},{"role":"장수","fem":false,"aliases":["이여송"],"files":{"젊은":"중국/명/이여송/젊은.png","중년":"중국/명/이여송/중년.png","노년":"중국/명/이여송/노년.png"}}]},{"key":"중원가상","people":[{"role":"문관","fem":false,"aliases":[],"files":{"젊은":"중국/명/일반/명나라_문관/젊은.png","중년":"중국/명/일반/명나라_문관/중년.png","노년":"중국/명/일반/명나라_문관/노년.png"}},{"role":"귀족","fem":true,"aliases":[],"files":{"젊은":"중국/명/일반/명나라_여성귀족/젊은.png","중년":"중국/명/일반/명나라_여성귀족/중년.png","노년":"중국/명/일반/명나라_여성귀족/노년.png"}}]},{"key":"거란","people":[{"role":"군주","fem":false,"aliases":["야율아보기","요 태조"],"files":{"젊은":"거란_요/야율아보기/젊은.png","중년":"거란_요/야율아보기/중년.png","노년":"거란_요/야율아보기/노년.png"}},{"role":"장수","fem":false,"aliases":["소배압"],"files":{"젊은":"거란_요/소배압/젊은.png","중년":"거란_요/소배압/중년.png","노년":"거란_요/소배압/노년.png"}}]},{"key":"거란가상","people":[{"role":"장수","fem":false,"aliases":[],"files":{"젊은":"거란_요/일반/거란_장수/젊은.png","중년":"거란_요/일반/거란_장수/중년.png","노년":"거란_요/일반/거란_장수/노년.png"}},{"role":"여성 사절","fem":true,"aliases":[],"files":{"젊은":"거란_요/일반/거란_여성사절/젊은.png","중년":"거란_요/일반/거란_여성사절/중년.png","노년":"거란_요/일반/거란_여성사절/노년.png"}}]},{"key":"말갈","people":[{"role":"족장","fem":false,"aliases":["흑수말갈 추장","흑수말갈_추장"],"files":{"젊은":"말갈/흑수말갈_추장/젊은.png","중년":"말갈/흑수말갈_추장/중년.png","노년":"말갈/흑수말갈_추장/노년.png"}},{"role":"여성 사절","fem":true,"aliases":[],"files":{"젊은":"말갈/속말말갈_여성사절/젊은.png","중년":"말갈/속말말갈_여성사절/중년.png","노년":"말갈/속말말갈_여성사절/노년.png"}}]},{"key":"왜","people":[{"role":"사절","fem":false,"aliases":[],"files":{"젊은":"왜_일본/아스카/아스카_남성사절/젊은.png","중년":"왜_일본/아스카/아스카_남성사절/중년.png","노년":"왜_일본/아스카/아스카_남성사절/노년.png"}},{"role":"왕실 인물","fem":true,"aliases":[],"files":{"젊은":"왜_일본/아스카/아스카_왕실여성/젊은.png","중년":"왜_일본/아스카/아스카_왕실여성/중년.png","노년":"왜_일본/아스카/아스카_왕실여성/노년.png"}}]},{"key":"헤이안일본","people":[{"role":"섭정","fem":false,"aliases":["후지와라 미치나가","후지와라_미치나가"],"files":{"젊은":"왜_일본/헤이안/후지와라_미치나가/젊은.png","중년":"왜_일본/헤이안/후지와라_미치나가/중년.png","노년":"왜_일본/헤이안/후지와라_미치나가/노년.png"}},{"role":"왕실 인물","fem":true,"aliases":[],"files":{"젊은":"왜_일본/헤이안/헤이안_여성귀족/젊은.png","중년":"왜_일본/헤이안/헤이안_여성귀족/중년.png","노년":"왜_일본/헤이안/헤이안_여성귀족/노년.png"}}]},{"key":"일본","people":[{"role":"군주","fem":false,"aliases":["도요토미 히데요시","도요토미_히데요시","풍신수길"],"files":{"젊은":"왜_일본/센고쿠/도요토미_히데요시/젊은.png","중년":"왜_일본/센고쿠/도요토미_히데요시/중년.png","노년":"왜_일본/센고쿠/도요토미_히데요시/노년.png"}},{"role":"장수","fem":false,"aliases":["가토 기요마사","가토_기요마사","가등청정"],"files":{"젊은":"왜_일본/센고쿠/가토_기요마사/젊은.png","중년":"왜_일본/센고쿠/가토_기요마사/중년.png","노년":"왜_일본/센고쿠/가토_기요마사/노년.png"}}]},{"key":"센고쿠가상","people":[{"role":"장수","fem":false,"aliases":[],"files":{"젊은":"왜_일본/센고쿠/일반/센고쿠_무장/젊은.png","중년":"왜_일본/센고쿠/일반/센고쿠_무장/중년.png","노년":"왜_일본/센고쿠/일반/센고쿠_무장/노년.png"}},{"role":"여성 사절","fem":true,"aliases":[],"files":{"젊은":"왜_일본/센고쿠/일반/센고쿠_여성사절/젊은.png","중년":"왜_일본/센고쿠/일반/센고쿠_여성사절/중년.png","노년":"왜_일본/센고쿠/일반/센고쿠_여성사절/노년.png"}}]},{"key":"발해","people":[{"role":"군주","fem":false,"aliases":["대조영","발해 고왕"],"files":{"젊은":"발해/대조영/젊은.png","중년":"발해/대조영/중년.png","노년":"발해/대조영/노년.png"}},{"role":"여성 사절","fem":true,"aliases":[],"files":{"젊은":"발해/발해_여성사절/젊은.png","중년":"발해/발해_여성사절/중년.png","노년":"발해/발해_여성사절/노년.png"}}]},{"key":"고려전기","people":[{"role":"군주","fem":false,"aliases":["왕건","고려 태조","태조 왕건"],"files":{"젊은":"고려/전기/왕건/젊은.png","중년":"고려/전기/왕건/중년.png","노년":"고려/전기/왕건/노년.png"}},{"role":"장수","fem":false,"aliases":["강감찬"],"files":{"젊은":"고려/전기/강감찬/젊은.png","중년":"고려/전기/강감찬/중년.png","노년":"고려/전기/강감찬/노년.png"}}]},{"key":"고려후기","people":[{"role":"군주","fem":false,"aliases":["공민왕","왕전"],"files":{"젊은":"고려/후기/공민왕/젊은.png","중년":"고려/후기/공민왕/중년.png","노년":"고려/후기/공민왕/노년.png"}},{"role":"왕비","fem":true,"aliases":["노국대장공주","노국공주"],"files":{"젊은":"고려/후기/노국대장공주/젊은.png","중년":"고려/후기/노국대장공주/중년.png","노년":"고려/후기/노국대장공주/노년.png"}}]},{"key":"고려가상","people":[{"role":"장수","fem":false,"aliases":[],"files":{"젊은":"고려/일반/고려_장수/젊은.png","중년":"고려/일반/고려_장수/중년.png","노년":"고려/일반/고려_장수/노년.png"}},{"role":"책사","fem":true,"aliases":[],"files":{"젊은":"고려/일반/고려_여성책사/젊은.png","중년":"고려/일반/고려_여성책사/중년.png","노년":"고려/일반/고려_여성책사/노년.png"}}]},{"key":"조선전기","people":[{"role":"군주","fem":false,"aliases":["이성계","조선 태조","태조 이성계"],"files":{"젊은":"조선/건국과_세종/이성계/젊은.png","중년":"조선/건국과_세종/이성계/중년.png","노년":"조선/건국과_세종/이성계/노년.png"}},{"role":"군주","fem":false,"aliases":["세종","세종대왕","충녕대군","이도"],"files":{"젊은":"조선/건국과_세종/세종/젊은.png","중년":"조선/건국과_세종/세종/중년.png","노년":"조선/건국과_세종/세종/노년.png"}}]},{"key":"조선왕실여성","people":[{"role":"왕비","fem":true,"aliases":["신덕왕후","신덕왕후 강씨"],"files":{"젊은":"조선/왕실/신덕왕후/젊은.png","중년":"조선/왕실/신덕왕후/중년.png","노년":"조선/왕실/신덕왕후/노년.png"}},{"role":"왕실 인물","fem":true,"aliases":[],"files":{"젊은":"조선/왕실/조선_왕실여성/젊은.png","중년":"조선/왕실/조선_왕실여성/중년.png","노년":"조선/왕실/조선_왕실여성/노년.png"}}]},{"key":"조선임진왜란","people":[{"role":"수군 장수","fem":false,"aliases":["이순신","충무공 이순신"],"files":{"젊은":"조선/임진왜란/이순신/젊은.png","중년":"조선/임진왜란/이순신/중년.png","노년":"조선/임진왜란/이순신/노년.png"}},{"role":"문신·책사","fem":false,"aliases":["유성룡","류성룡","서애 유성룡"],"files":{"젊은":"조선/임진왜란/유성룡/젊은.png","중년":"조선/임진왜란/유성룡/중년.png","노년":"조선/임진왜란/유성룡/노년.png"}}]},{"key":"조선가상","people":[{"role":"문신·책사","fem":false,"aliases":[],"files":{"젊은":"조선/일반/조선_문관/젊은.png","중년":"조선/일반/조선_문관/중년.png","노년":"조선/일반/조선_문관/노년.png"}},{"role":"장수","fem":true,"aliases":[],"files":{"젊은":"조선/일반/조선_여성장수/젊은.png","중년":"조선/일반/조선_여성장수/중년.png","노년":"조선/일반/조선_여성장수/노년.png"}}]},{"key":"몽골","people":[{"role":"장수","fem":false,"aliases":["살리타","살례탑"],"files":{"젊은":"몽골/살리타/젊은.png","중년":"몽골/살리타/중년.png","노년":"몽골/살리타/노년.png"}},{"role":"귀족","fem":true,"aliases":[],"files":{"젊은":"몽골/몽골_여성귀족/젊은.png","중년":"몽골/몽골_여성귀족/중년.png","노년":"몽골/몽골_여성귀족/노년.png"}}]},{"key":"여진","people":[{"role":"군주","fem":false,"aliases":["누르하치"],"files":{"젊은":"여진/누르하치/젊은.png","중년":"여진/누르하치/중년.png","노년":"여진/누르하치/노년.png"}},{"role":"여성 사절","fem":true,"aliases":[],"files":{"젊은":"여진/여진_여성사절/젊은.png","중년":"여진/여진_여성사절/중년.png","노년":"여진/여진_여성사절/노년.png"}}]},{"key":"고려_생활","people":[{"role":"청자 상인","kind":"folk","fem":true,"aliases":[],"files":{"젊은":"고려/일반/고려_청자상인/젊은.png","중년":"고려/일반/고려_청자상인/중년.png","노년":"고려/일반/고려_청자상인/노년.png"}},{"role":"승려","kind":"wit","fem":false,"aliases":[],"files":{"젊은":"고려/일반/고려_승려/젊은.png","중년":"고려/일반/고려_승려/중년.png","노년":"고려/일반/고려_승려/노년.png"}}]},{"key":"고려_군무","people":[{"role":"문신","kind":"wit","fem":false,"aliases":[],"files":{"젊은":"고려/일반/고려_문신/젊은.png","중년":"고려/일반/고려_문신/중년.png","노년":"고려/일반/고려_문신/노년.png"}},{"role":"성곽 수비대장","kind":"gen","fem":true,"aliases":[],"files":{"젊은":"고려/일반/고려_성곽수비대장/젊은.png","중년":"고려/일반/고려_성곽수비대장/중년.png","노년":"고려/일반/고려_성곽수비대장/노년.png"}}]},{"key":"조선_고을","people":[{"role":"의녀","kind":"wit","fem":true,"aliases":[],"files":{"젊은":"조선/일반/조선_의녀/젊은.png","중년":"조선/일반/조선_의녀/중년.png","노년":"조선/일반/조선_의녀/노년.png"},"fromYear":1406},{"role":"고을 수령","kind":"wit","fem":false,"aliases":[],"files":{"젊은":"조선/일반/조선_수령/젊은.png","중년":"조선/일반/조선_수령/중년.png","노년":"조선/일반/조선_수령/노년.png"}}]},{"key":"조선_진중","people":[{"role":"여성 의병 궁수","kind":"gen","fem":true,"aliases":[],"files":{"젊은":"조선/일반/조선_여성의병궁수/젊은.png","중년":"조선/일반/조선_여성의병궁수/중년.png","노년":"조선/일반/조선_여성의병궁수/노년.png"}},{"role":"수군 장수","kind":"gen","fem":false,"aliases":[],"files":{"젊은":"조선/일반/조선_수군장수/젊은.png","중년":"조선/일반/조선_수군장수/중년.png","노년":"조선/일반/조선_수군장수/노년.png"}}]},{"key":"조선_민가","people":[{"role":"주막 주인","kind":"folk","fem":true,"aliases":[],"files":{"젊은":"조선/일반/조선_주막주인/젊은.png","중년":"조선/일반/조선_주막주인/중년.png","노년":"조선/일반/조선_주막주인/노년.png"}},{"role":"역관","kind":"wit","fem":false,"aliases":[],"files":{"젊은":"조선/일반/조선_역관/젊은.png","중년":"조선/일반/조선_역관/중년.png","노년":"조선/일반/조선_역관/노년.png"}}]},{"key":"위_민정","people":[{"role":"관아 서리","kind":"wit","fem":false,"aliases":[],"files":{"젊은":"중국/위/일반/위나라_서리/젊은.png","중년":"중국/위/일반/위나라_서리/중년.png","노년":"중국/위/일반/위나라_서리/노년.png"}},{"role":"직조 장인","kind":"folk","fem":true,"aliases":[],"files":{"젊은":"중국/위/일반/위나라_직조장인/젊은.png","중년":"중국/위/일반/위나라_직조장인/중년.png","노년":"중국/위/일반/위나라_직조장인/노년.png"}}]},{"key":"당_문무","people":[{"role":"여성 기마 장수","kind":"gen","fem":true,"aliases":[],"files":{"젊은":"중국/당/일반/당나라_여성기마장수/젊은.png","중년":"중국/당/일반/당나라_여성기마장수/중년.png","노년":"중국/당/일반/당나라_여성기마장수/노년.png"}},{"role":"문관 사절","kind":"wit","fem":false,"aliases":[],"files":{"젊은":"중국/당/일반/당나라_문관사절/젊은.png","중년":"중국/당/일반/당나라_문관사절/중년.png","노년":"중국/당/일반/당나라_문관사절/노년.png"}}]},{"key":"송_도시","people":[{"role":"약재상","kind":"folk","fem":true,"aliases":[],"files":{"젊은":"중국/송/일반/송나라_약재상/젊은.png","중년":"중국/송/일반/송나라_약재상/중년.png","노년":"중국/송/일반/송나라_약재상/노년.png"}},{"role":"의원","kind":"wit","fem":false,"aliases":[],"files":{"젊은":"중국/송/일반/송나라_의원/젊은.png","중년":"중국/송/일반/송나라_의원/중년.png","노년":"중국/송/일반/송나라_의원/노년.png"}}]},{"key":"명_변방","people":[{"role":"변방 수비 장수","kind":"gen","fem":false,"aliases":[],"files":{"젊은":"중국/명/일반/명나라_변방수비장수/젊은.png","중년":"중국/명/일반/명나라_변방수비장수/중년.png","노년":"중국/명/일반/명나라_변방수비장수/노년.png"}},{"role":"여성 통역관","kind":"wit","fem":true,"aliases":[],"files":{"젊은":"중국/명/일반/명나라_여성통역관/젊은.png","중년":"중국/명/일반/명나라_여성통역관/중년.png","노년":"중국/명/일반/명나라_여성통역관/노년.png"}}]},{"key":"거란_변방","people":[{"role":"목축 장로","kind":"folk","fem":false,"aliases":[],"files":{"젊은":"거란_요/일반/거란_목축장로/젊은.png","중년":"거란_요/일반/거란_목축장로/중년.png","노년":"거란_요/일반/거란_목축장로/노년.png"}},{"role":"여성 기마 정찰병","kind":"gen","fem":true,"aliases":[],"files":{"젊은":"거란_요/일반/거란_여성기마정찰/젊은.png","중년":"거란_요/일반/거란_여성기마정찰/중년.png","노년":"거란_요/일반/거란_여성기마정찰/노년.png"}}]},{"key":"말갈_북방","people":[{"role":"산림 정찰병","kind":"gen","fem":false,"aliases":[],"files":{"젊은":"말갈/일반/말갈_산림정찰병/젊은.png","중년":"말갈/일반/말갈_산림정찰병/중년.png","노년":"말갈/일반/말갈_산림정찰병/노년.png"}},{"role":"여성 장로","kind":"folk","fem":true,"aliases":[],"files":{"젊은":"말갈/일반/말갈_여성장로/젊은.png","중년":"말갈/일반/말갈_여성장로/중년.png","노년":"말갈/일반/말갈_여성장로/노년.png"}}]},{"key":"발해_관문","people":[{"role":"문관 사절","kind":"wit","fem":false,"aliases":[],"files":{"젊은":"발해/일반/발해_문관사절/젊은.png","중년":"발해/일반/발해_문관사절/중년.png","노년":"발해/일반/발해_문관사절/노년.png"}},{"role":"여성 성곽 수비대장","kind":"gen","fem":true,"aliases":[],"files":{"젊은":"발해/일반/발해_여성성곽수비/젊은.png","중년":"발해/일반/발해_여성성곽수비/중년.png","노년":"발해/일반/발해_여성성곽수비/노년.png"}}]},{"key":"왜_아스카장인","people":[{"role":"보병 지휘관","kind":"gen","fem":false,"aliases":[],"files":{"젊은":"왜_일본/아스카/일반/아스카_보병지휘관/젊은.png","중년":"왜_일본/아스카/일반/아스카_보병지휘관/중년.png","노년":"왜_일본/아스카/일반/아스카_보병지휘관/노년.png"}},{"role":"직조 장인","kind":"folk","fem":true,"aliases":[],"files":{"젊은":"왜_일본/아스카/일반/아스카_직조장인/젊은.png","중년":"왜_일본/아스카/일반/아스카_직조장인/중년.png","노년":"왜_일본/아스카/일반/아스카_직조장인/노년.png"}}]},{"key":"일본_포구","people":[{"role":"승려","kind":"wit","fem":false,"aliases":[],"files":{"젊은":"왜_일본/센고쿠/일반/센고쿠_승려/젊은.png","중년":"왜_일본/센고쿠/일반/센고쿠_승려/중년.png","노년":"왜_일본/센고쿠/일반/센고쿠_승려/노년.png"}},{"role":"포구 상인","kind":"folk","fem":true,"aliases":[],"files":{"젊은":"왜_일본/센고쿠/일반/센고쿠_포구상인/젊은.png","중년":"왜_일본/센고쿠/일반/센고쿠_포구상인/중년.png","노년":"왜_일본/센고쿠/일반/센고쿠_포구상인/노년.png"}}]},{"key":"몽골_진영","people":[{"role":"진영 의원","kind":"wit","fem":false,"aliases":[],"files":{"젊은":"몽골/일반/몽골_진영의원/젊은.png","중년":"몽골/일반/몽골_진영의원/중년.png","노년":"몽골/일반/몽골_진영의원/노년.png"}},{"role":"여성 기마대장","kind":"gen","fem":true,"aliases":[],"files":{"젊은":"몽골/일반/몽골_여성기마대장/젊은.png","중년":"몽골/일반/몽골_여성기마대장/중년.png","노년":"몽골/일반/몽골_여성기마대장/노년.png"}}]},{"key":"여진_산길","people":[{"role":"척후대장","kind":"gen","fem":false,"aliases":[],"files":{"젊은":"여진/일반/여진_척후대장/젊은.png","중년":"여진/일반/여진_척후대장/중년.png","노년":"여진/일반/여진_척후대장/노년.png"}},{"role":"교역 장로","kind":"folk","fem":true,"aliases":[],"files":{"젊은":"여진/일반/여진_교역장로/젊은.png","중년":"여진/일반/여진_교역장로/중년.png","노년":"여진/일반/여진_교역장로/노년.png"}}]}];
  const root = '37_시대확장_초상/';
  const names = new Map();
  const generic = new Map();
  for (const pack of packs) {
    generic.set(pack.key, pack.people.filter(person => person.aliases.length === 0));
    for (const person of pack.people) {
      for (const alias of person.aliases) names.set(normalize(alias), person);
    }
  }

  const genericGroups = {
    위: ['위'], 명: ['중원가상'], 송: ['송'],
    거란: ['거란가상'], 말갈: ['말갈'], 왜: ['왜'],
    일본: ['센고쿠가상'], 헤이안일본: ['헤이안일본'],
    발해: ['발해'], 고려전기: ['고려가상'], 고려후기: ['고려가상'],
    조선전기: ['조선가상', '조선왕실여성'], 조선임진왜란: ['조선가상', '조선왕실여성'],
    몽골: ['몽골'], 여진: ['여진']
  };

  function normalize(name) {
    return (name || '').trim().replace(/[_\s]+/g, ' ');
  }

  function scenarioYear() {
    const active = typeof G !== 'undefined' && G;
    const menu = typeof UI !== 'undefined' && UI.opt;
    const id = menu && UI.screen === 'title' ? menu.scenario : active?.scenario || menu?.scenario;
    return SCENARIOS.find(s => s.id === id)?.year ?? active?.year ?? 0;
  }

  function portraitGroup(nation, year) {
    if (nation === '고려' || nation === '삼별초' || nation === '기씨 일족') return year >= 1350 ? '고려후기' : '고려전기';
    if (nation === '동북면') return '고려후기';
    if (nation === '조선' || nation === '의병') return year >= 1550 ? '조선임진왜란' : '조선전기';
    if (nation === '발해' || nation === '진국') return '발해';
    if (nation === '당' || nation === '송' || nation === '명') return nation;

    const style = NATION_NAMESTYLE[nation];
    if (style === 'han') return year >= 1368 ? '명' : year >= 960 ? '송' : year >= 581 ? '당' : '위';
    if (style === 'nihon') {
      if (year >= 1467) return '일본';
      if (year < 1185) return year >= 794 ? '헤이안일본' : '왜';
      return null;
    }
    return ({wa: '왜', khitan: '거란', mohe: '말갈', mongol: '몽골', jurchen: '여진'})[style];
  }


  const addedGroups = {
    위: ['위_민정'], 당: ['당_문무'], 송: ['송_도시'], 명: ['명_변방'],
    거란: ['거란_변방'], 말갈: ['말갈_북방'], 발해: ['발해_관문'],
    왜: ['왜_아스카장인'], 일본: ['일본_포구'], 몽골: ['몽골_진영'], 여진: ['여진_산길'],
    고려전기: ['고려_생활', '고려_군무'], 고려후기: ['고려_생활', '고려_군무'],
    조선전기: ['조선_고을', '조선_민가'], 조선임진왜란: ['조선_고을', '조선_민가', '조선_진중']
  };
  const legacyKinds = {
    '왕실 인물': 'royal', '왕비': 'royal', '장수': 'gen',
    '책사': 'wit', '사절': 'wit', '여성 사절': 'wit', '문관': 'wit', '문신·책사': 'wit',
    '귀족': 'folk'
  };
  const skillCostumes = [
    ['navy', /수군/], ['siegeDef', /성곽|수비/],
    ['archery', /궁수/], ['horse', /기마/], ['ambush', /정찰|척후/]
  ];

  function roleKind(o) {
    if (o.king || o.queen || o.consort || o.role === '왕') return 'royal';
    if (o.role === '장군') return 'gen';
    if (o.role === '책사') return 'wit';
    return 'folk';
  }

  function genericPortrait(o, group, female, year) {
    const loadPool = keys => (keys || []).flatMap(key => generic.get(key) || []).filter(person =>
      person.fem === female && (!person.fromYear || person.fromYear <= year)
    );
    const original = loadPool(genericGroups[group]);
    const available = [...original, ...loadPool(addedGroups[group])];
    const kind = roleKind(o);
    const exactRole = available.filter(person => person.role === o.role);
    const matched = available.filter(person => (person.kind || legacyKinds[person.role]) === kind);
    const choose = pool => pool[nameHash(o.hn0 || o.name) % pool.length];
    if (exactRole.length) return choose(exactRole);
    if (matched.length) {
      const specialties = (o.skills || []).flatMap(skill => skillCostumes.filter(pair => pair[0] === skill).map(pair => pair[1]));
      const skilled = matched.filter(person => specialties.some(look => look.test(person.role)));
      return choose(skilled.length ? skilled : matched);
    }
    if (female && o.wife) {
      const court = original.find(person => person.role === '왕실 인물');
      if (court) return court;
    }
    return original.length ? choose(original) : null;
  }

  const existingPath = facePath;
  facePath = function(o) {
    if (!o?.name || o.face) return existingPath.call(this, o);
    const female = isF(o);
    const exact = [o.historicalName, o.hn0, o.name].map(key => names.get(normalize(key))).find(person => person?.fem === female);
    const year = scenarioYear();
    const person = exact || genericPortrait(o, portraitGroup(o.nation, year), female, year);
    if (!person) return existingPath.call(this, o);
    const age = Number(o.age) || 35;
    const stage = age < 36 ? '젊은' : age < 60 ? '중년' : '노년';
    return root + person.files[stage].slice(0, -4);
  };
})();
