/* 🔤 English：Dialogue Practice 對話練習題庫（含文法陷阱：Do/Does/Did/Is/Are/Can/代名詞/時態）
   每題同時支援兩種方向：
   - Q → A：看問句選出正確回答（a + aTraps）
   - A → Q：看回答選出正確問句（q + qTraps）
*/
window.EN_DIALOGUE = [
  // ==================== lv 1：簡單日常對話（Ollie / 珊珊，40 題） ====================
  { lv: 1, q: 'Do you like apples?', a: 'Yes, I do.',
    aTraps: ['Yes, I like.', 'Yes, I am.', 'Yes, it is.'],
    qTraps: ['Are you like apples?', 'Is you like apples?', 'Can you like apples?'],
    tip: 'Do you... 開頭的問句，肯定回答要用 Yes, I do.，不能說 Yes, I like.！' },
  { lv: 1, q: 'Do you like milk?', a: 'No, I don’t.',
    aTraps: ['No, I not like.', 'No, I am not.', 'No, I can’t.'],
    qTraps: ['Are you like milk?', 'Does you like milk?', 'Is you like milk?'],
    tip: 'Do you... 問句的否定簡答是 No, I don’t.！' },
  { lv: 1, q: 'Do you have a dog?', a: 'Yes, I do.',
    aTraps: ['Yes, I have.', 'Yes, I am.', 'Yes, I can.'],
    qTraps: ['Are you have a dog?', 'Is you have a dog?', 'Does you have a dog?'],
    tip: '問句用 Do you have...?，簡答記得用 Yes, I do.！' },
  { lv: 1, q: 'Do you have a cat?', a: 'No, I don’t.',
    aTraps: ['No, I haven’t.', 'No, I am not.', 'No, it isn’t.'],
    qTraps: ['Are you have a cat?', 'Does you have a cat?', 'Can you have a cat?'],
    tip: 'Do you...? 的否定回答固定配 No, I don’t.！' },
  { lv: 1, q: 'Do you play soccer?', a: 'Yes, I do.',
    aTraps: ['Yes, I play.', 'Yes, I am.', 'Yes, I can.'],
    qTraps: ['Are you play soccer?', 'Is you play soccer?', 'Does you play soccer?'],
    tip: '問句開頭是 Do，回答也要用 do 呼應！' },
  { lv: 1, q: 'Do you like bananas?', a: 'Yes, I do.',
    aTraps: ['Yes, I like.', 'Yes, I are.', 'Yes, they do.'],
    qTraps: ['Are you like bananas?', 'Do she like bananas?', 'Is you like bananas?'],
    tip: '用 Do you... 問你，答句用 Yes, I do.！' },
  { lv: 1, q: 'Are you happy?', a: 'Yes, I am.',
    aTraps: ['Yes, I do.', 'Yes, I happy.', 'Yes, you are.'],
    qTraps: ['Do you happy?', 'Can you happy?', 'Is you happy?'],
    tip: 'be 動詞 Are you...? 問句，回答要用 Yes, I am.！' },
  { lv: 1, q: 'Are you hungry?', a: 'No, I’m not.',
    aTraps: ['No, I don’t.', 'No, I not.', 'No, I can’t.'],
    qTraps: ['Do you hungry?', 'Does you hungry?', 'Is you hungry?'],
    tip: 'Are you...? 的否定簡答是 No, I’m not.！' },
  { lv: 1, q: 'Are you sleepy?', a: 'Yes, I am.',
    aTraps: ['Yes, I do.', 'Yes, I can.', 'Yes, I sleep.'],
    qTraps: ['Do you sleepy?', 'Are he sleepy?', 'Can you sleepy?'],
    tip: 'Are you...? 配 I am，不要用成 I do！' },
  { lv: 1, q: 'Are you a student?', a: 'Yes, I am.',
    aTraps: ['Yes, I do.', 'Yes, it is.', 'Yes, I are.'],
    qTraps: ['Do you a student?', 'Is you a student?', 'Can you a student?'],
    tip: 'Are you a student? 問身分，要用 Yes, I am.！' },
  { lv: 1, q: 'Can you swim?', a: 'Yes, I can.',
    aTraps: ['Yes, I do.', 'Yes, I am.', 'Yes, I swim.'],
    qTraps: ['Do you can swim?', 'Are you swim?', 'Is you swim?'],
    tip: 'Can you...? 問能力，回答也要用 can：Yes, I can.！' },
  { lv: 1, q: 'Can you jump high?', a: 'Yes, I can.',
    aTraps: ['Yes, I jump.', 'Yes, I do.', 'Yes, I am.'],
    qTraps: ['Are you jump high?', 'Do you can jump high?', 'Is you jump high?'],
    tip: '問句開頭是 Can，肯定簡答用 Yes, I can.！' },
  { lv: 1, q: 'Can you fly?', a: 'No, I can’t.',
    aTraps: ['No, I don’t.', 'No, I am not.', 'No, I not fly.'],
    qTraps: ['Are you fly?', 'Do you can fly?', 'Is you fly?'],
    tip: 'Can you...? 否定簡答用 No, I can’t.！' },
  { lv: 1, q: 'Can you sing?', a: 'Yes, I can.',
    aTraps: ['Yes, I sing.', 'Yes, I do.', 'Yes, it can.'],
    qTraps: ['Are you sing?', 'Is you sing?', 'Do you can sing?'],
    tip: 'Can you...? → Yes, I can.，不能說 Yes, I do.！' },
  { lv: 1, q: 'Is this a book?', a: 'Yes, it is.',
    aTraps: ['Yes, it does.', 'Yes, I am.', 'Yes, this do.'],
    qTraps: ['Do this a book?', 'Are this a book?', 'Can this a book?'],
    tip: 'Is this...? 問東西，單數要用 Yes, it is.！' },
  { lv: 1, q: 'Is it a cat?', a: 'No, it isn’t.',
    aTraps: ['No, it doesn’t.', 'No, I’m not.', 'No, it don’t.'],
    qTraps: ['Does it a cat?', 'Are it a cat?', 'Can it a cat?'],
    tip: 'Is it...? 的否定簡答是 No, it isn’t.！' },
  { lv: 1, q: 'Is it raining?', a: 'Yes, it is.',
    aTraps: ['Yes, it does.', 'Yes, it can.', 'Yes, I am.'],
    qTraps: ['Does it raining?', 'Are it raining?', 'Can it raining?'],
    tip: '進行式 Is it raining? 回答用 Yes, it is.！' },
  { lv: 1, q: 'Is he your brother?', a: 'Yes, he is.',
    aTraps: ['Yes, he does.', 'Yes, she is.', 'Yes, I am.'],
    qTraps: ['Is she your brother?', 'Does he your brother?', 'Are he your brother?'],
    tip: '問 he（男生），回答也要保持 he：Yes, he is.！' },
  { lv: 1, q: 'Is she your mom?', a: 'Yes, she is.',
    aTraps: ['Yes, he is.', 'Yes, she does.', 'Yes, I am.'],
    qTraps: ['Is he your mom?', 'Does she your mom?', 'Are she your mom?'],
    tip: '問 she（女生），回答也要用 she：Yes, she is.！' },
  { lv: 1, q: 'Are they frogs?', a: 'Yes, they are.',
    aTraps: ['Yes, they do.', 'Yes, it is.', 'Yes, he is.'],
    qTraps: ['Is they frogs?', 'Do they frogs?', 'Are it frogs?'],
    tip: 'Are they...?（複數）回答用 Yes, they are.！' },
  { lv: 1, q: 'Are they ducks?', a: 'No, they aren’t.',
    aTraps: ['No, they don’t.', 'No, it isn’t.', 'No, I’m not.'],
    qTraps: ['Do they ducks?', 'Is they ducks?', 'Can they ducks?'],
    tip: 'Are they...? 的否定簡答用 No, they aren’t.！' },
  { lv: 1, q: 'What color is the sky?', a: 'It is blue.',
    aTraps: ['Yes, it is.', 'I am seven.', 'It is a cat.'],
    qTraps: ['How old is the sky?', 'Where is the sky?', 'Is the sky blue?'],
    tip: 'What color...? 是在問顏色，要回答顏色 It is blue.！' },
  { lv: 1, q: 'What color is the banana?', a: 'It is yellow.',
    aTraps: ['Yes, I do.', 'Yes, it is.', 'I like dogs.'],
    qTraps: ['Do you like bananas?', 'Where is the banana?', 'How many bananas?'],
    tip: '問 What color，不能回答 Yes / No！' },
  { lv: 1, q: 'How are you?', a: 'I’m fine, thank you.',
    aTraps: ['I’m seven.', 'Yes, I am.', 'It is red.'],
    qTraps: ['How old are you?', 'Who are you?', 'Are you happy?'],
    tip: 'How are you? 是在問好嗎，回答 I’m fine, thank you.！' },
  { lv: 1, q: 'How old are you?', a: 'I am seven.',
    aTraps: ['I’m fine, thank you.', 'Yes, I am.', 'It is green.'],
    qTraps: ['How are you?', 'What color is it?', 'Are you seven?'],
    tip: 'How old...? 問年齡，要回答數字歲數！' },
  { lv: 1, q: 'What is your name?', a: 'My name is Leo.',
    aTraps: ['I am fine.', 'Yes, I am.', 'It is a pen.'],
    qTraps: ['How old are you?', 'Where are you?', 'Is your name Leo?'],
    tip: 'What is your name? 問名字，回答 My name is...! ' },
  { lv: 1, q: 'Where is the ball?', a: 'It’s under the chair.',
    aTraps: ['Yes, it is.', 'It is red.', 'I am six.'],
    qTraps: ['What color is the ball?', 'Is the ball big?', 'How old is the ball?'],
    tip: 'Where...? 是在問位置，回答地點或方位！' },
  { lv: 1, q: 'How many pens do you have?', a: 'I have three pens.',
    aTraps: ['Yes, I do.', 'It is blue.', 'I am fine.'],
    qTraps: ['Do you have pens?', 'What color are the pens?', 'Where are the pens?'],
    tip: 'How many...? 問數量，要回答有幾個！' },
  { lv: 1, q: 'What is this?', a: 'It is a pencil.',
    aTraps: ['Yes, it is.', 'I am happy.', 'He is my dad.'],
    qTraps: ['Is this a pencil?', 'Who is he?', 'Where is the pencil?'],
    tip: 'What is this? 問「這是什麼」，不能回答 Yes, it is.！' },
  { lv: 1, q: 'Who is that boy?', a: 'He is my friend.',
    aTraps: ['It is a dog.', 'Yes, he is.', 'I am eight.'],
    qTraps: ['What is this?', 'Is he your friend?', 'Where is the boy?'],
    tip: 'Who...? 問「是誰」，回答人的身分！' },

  // ==================== lv 2：進階長對話與文法陷阱（Vic，35 題） ====================
  { lv: 2, q: 'Does your brother play basketball every Saturday morning with his friends?', a: 'Yes, he does. He loves playing outdoors.',
    aTraps: ['Yes, he plays. He loves playing outdoors.', 'Yes, he do. He loves playing outdoors.', 'Yes, he is. He loves playing outdoors.'],
    qTraps: ['Do your brother play basketball every Saturday morning?', 'Is your brother play basketball every Saturday morning?', 'Does your sister play basketball every Saturday morning?'],
    tip: '主詞 your brother 是單數男生，Does 問句要回答 Yes, he does.！' },
  { lv: 2, q: 'Did you and Mia finish the science poster for tomorrow’s class?', a: 'Yes, we did. We finished it before dinner.',
    aTraps: ['Yes, we finished. We did it before dinner.', 'Yes, we do. We finished it before dinner.', 'Yes, I did. We finished it before dinner.'],
    qTraps: ['Do you and Mia finish the science poster yesterday?', 'Did you and Mia finished the science poster?', 'Are you and Mia finish the science poster?'],
    tip: 'you and Mia 合起來是「我們（we）」，過去式 Did 問句要用 Yes, we did.！' },
  { lv: 2, q: 'Your sister wasn’t at the library yesterday afternoon, was she?', a: 'No, she wasn’t. She stayed home because she had a cold.',
    aTraps: ['No, she didn’t. She stayed home because she had a cold.', 'No, she isn’t. She stayed home because she had a cold.', 'No, she weren’t. She stayed home because she had a cold.'],
    qTraps: ['Your sister didn’t at the library yesterday, did she?', 'Your brother wasn’t at the library yesterday, was he?', 'Your sister isn’t at the library yesterday, is she?'],
    tip: '附加問句用過去式 be 動詞 was she?，否定回答就要用 No, she wasn’t.！' },
  { lv: 2, q: 'How long did it take your family to drive from Taipei to Hualien?', a: 'It took us about three hours because of the traffic.',
    aTraps: ['We drove there at three o’clock.', 'Yes, it did. It took about three hours.', 'It takes us about three hours yesterday.'],
    qTraps: ['How far did your family drive from Taipei to Hualien?', 'What time did your family drive to Hualien?', 'How often do you drive to Hualien?'],
    tip: 'How long did it take? 問「花了多久時間」，要用過去式 It took ...！' },
  { lv: 2, q: 'How often does Leo practice swimming at the sports center?', a: 'He practices three times a week after school.',
    aTraps: ['He practiced for three hours yesterday.', 'Yes, he does. He loves swimming.', 'He goes to the pool at four o’clock.'],
    qTraps: ['How long does Leo practice swimming?', 'Where does Leo practice swimming?', 'What time does Leo practice swimming?'],
    tip: 'How often 問「多久一次（頻率）」，要回答 three times a week / every day！' },
  { lv: 2, q: 'Will the school hold the field trip if it rains heavily tomorrow?', a: 'No, it won’t. We will visit the museum instead.',
    aTraps: ['No, it doesn’t. We will visit the museum instead.', 'No, it isn’t. We will visit the museum instead.', 'No, it didn’t. We will visit the museum instead.'],
    qTraps: ['Does the school hold the field trip if it rains tomorrow?', 'Is the school hold the field trip tomorrow?', 'Did the school hold the field trip tomorrow?'],
    tip: 'Will 問句問未來發生的事，否定簡答要用 No, it won’t.！' },
  { lv: 2, q: 'Excuse me, could you tell me where the nearest MRT station is?', a: 'Sure! Walk straight for two blocks and turn left.',
    aTraps: ['Yes, I could. It is a big station.', 'No, I don’t like taking the MRT.', 'Yes, it is near the station.'],
    qTraps: ['Could you tell me what time the train arrives?', 'Do you know how much the ticket is?', 'Where did you buy that MRT card?'],
    tip: '問路句型 where ... is? 要回答方向與距離，不能只回答 Yes, I could.！' },
  { lv: 2, q: 'Why didn’t you answer my phone call last night around eight?', a: 'Sorry! I was taking a shower and didn’t hear it ring.',
    aTraps: ['No, I didn’t answer it last night.', 'Yes, I was taking a shower right now.', 'Because I am going to sleep tomorrow.'],
    qTraps: ['Did you answer my phone call last night?', 'When did you call me last night?', 'Why don’t you answer the phone now?'],
    tip: 'Why didn’t...? 問過去沒做的原因，要用過去進行式說明當時正在做什麼！' },
  { lv: 2, q: 'Have you ever tried making dumplings with your grandmother?', a: 'Yes, I have. We make them every Lunar New Year.',
    aTraps: ['Yes, I did. We make them every Lunar New Year.', 'Yes, I do. We make them every Lunar New Year.', 'Yes, I tried. We make them every Lunar New Year.'],
    qTraps: ['Do you ever tried making dumplings?', 'Did you ever tried making dumplings?', 'Are you ever tried making dumplings?'],
    tip: 'Have you ever...? 問經驗（現在完成式），簡答要用 Yes, I have.！' },
  { lv: 2, q: 'Has your cousin visited the new dinosaur museum yet?', a: 'No, he hasn’t. He plans to go there this weekend.',
    aTraps: ['No, he doesn’t. He plans to go this weekend.', 'No, he didn’t. He plans to go this weekend.', 'No, she hasn’t. He plans to go this weekend.'],
    qTraps: ['Have your cousin visited the dinosaur museum yet?', 'Did your cousin visited the dinosaur museum yet?', 'Does your cousin visit the dinosaur museum yet?'],
    tip: '單數主詞 your cousin 配 Has，否定簡答用 No, he hasn’t.！' },
  { lv: 2, q: 'Would you mind turning down the TV while I finish my math homework?', a: 'Not at all! I’ll turn it down right away.',
    aTraps: ['Yes, I do mind. I’ll turn it down right away.', 'Yes, I turn it down right away.', 'No, I don’t turn it down.'],
    qTraps: ['Do you mind turn down the TV?', 'Would you like turning down the TV?', 'Are you minding the TV volume?'],
    tip: '陷阱！Would you mind...? 表示「你介意嗎」，答應幫忙要說 Not at all! / Of course not!（表示不介意）！' },
  { lv: 2, q: 'How about going cycling along the riverbank this Sunday afternoon?', a: 'That sounds awesome! Let’s bring plenty of water.',
    aTraps: ['Yes, I do. I like cycling every day.', 'I went cycling last Sunday afternoon.', 'Because the weather was rainy yesterday.'],
    qTraps: ['How did you go cycling last Sunday?', 'Do you like cycling every day?', 'When did you buy your bicycle?'],
    tip: 'How about V-ing? 是在提議活動，回應要用 That sounds great / awesome!！' },
  { lv: 2, q: 'What were you and your dad doing when the power went out?', a: 'We were playing a board game by the dining table.',
    aTraps: ['We play a board game every Friday.', 'Yes, we were playing a board game.', 'We will play a board game tomorrow.'],
    qTraps: ['Did you play a board game when the power went out?', 'What are you doing right now?', 'Where will you play a board game?'],
    tip: '問句用過去進行式 What were you doing?，回答也要保持 We were V-ing！' },
  { lv: 2, q: 'Which subject do you find more challenging, English grammar or science?', a: 'I find English grammar more challenging, so I practice more.',
    aTraps: ['Yes, I do. I like both of them.', 'No, I don’t find it interesting.', 'I study science on Tuesday mornings.'],
    qTraps: ['Do you find English grammar challenging?', 'When do you have science class?', 'Who teaches English grammar?'],
    tip: 'Which... A or B? 是二選一比較題，一定要選出其中一個，不能回 Yes / No！' },
  { lv: 2, q: 'Your parents don’t let you play video games on school nights, do they?', a: 'No, they don’t. I can only play on weekends.',
    aTraps: ['Yes, they don’t. I can only play on weekends.', 'No, they aren’t. I can only play on weekends.', 'No, they doesn’t. I can only play on weekends.'],
    qTraps: ['Your parents doesn’t let you play games, does they?', 'Your parents didn’t let you play games, did they?', 'Your parents aren’t let you play games, are they?'],
    tip: '注意英文邏輯！事實上是「不准玩」，所以一定要用 No, they don’t.！' },
  { lv: 2, q: 'How much did those running shoes cost at the department store?', a: 'They cost about two thousand dollars, but they were on sale.',
    aTraps: ['It cost about two thousand dollars.', 'Yes, they did. I bought them yesterday.', 'I bought three pairs of running shoes.'],
    qTraps: ['How many running shoes did you buy?', 'Where did you buy those running shoes?', 'How much does this shirt cost?'],
    tip: 'running shoes 是複數（一雙），問句用 those，回答主詞要用 They！' },
  { lv: 2, q: 'Can you help me carry these heavy boxes upstairs before Mom gets back?', a: 'Sure, just give me a second to put on my shoes.',
    aTraps: ['Yes, I do. I love heavy boxes.', 'No, I didn’t carry them upstairs.', 'Yes, I am carrying them yesterday.'],
    qTraps: ['Do you help me carry these boxes yesterday?', 'Are you help me carry these boxes?', 'What is inside these heavy boxes?'],
    tip: 'Can you help me...? 是請求幫忙，自然回應可以用 Sure! 或 Of course!！' },
  { lv: 2, q: 'I’m really sorry I accidentally spilled juice on your notebook!', a: 'It’s okay, accidents happen. Let’s wipe it dry quickly.',
    aTraps: ['You’re welcome! Here is my notebook.', 'Yes, I am sorry about your notebook.', 'Nice to meet you too!'],
    qTraps: ['Thank you so much for your help!', 'Could you lend me your notebook?', 'What color is your new notebook?'],
    tip: '對方道歉說 I’m sorry 時，禮貌回應是 It’s okay / No problem / That’s fine，不能說 You’re welcome！' },
  { lv: 2, q: 'Thank you so much for lending me your umbrella during the rainstorm!', a: 'You’re welcome! Just return it to me whenever you’re free.',
    aTraps: ['It’s okay! Accidents happen all the time.', 'Yes, I do. I have two umbrellas.', 'No, thank you. I’m not thirsty.'],
    qTraps: ['I’m sorry I lost your umbrella yesterday.', 'Would you like to borrow my umbrella?', 'Where did you leave your umbrella?'],
    tip: '聽到 Thank you for... 的道謝，回應要用 You’re welcome / Anytime / My pleasure！' },
  { lv: 2, q: 'Are the kids still sleeping, or have they already woken up?', a: 'They’ve already woken up and are brushing their teeth.',
    aTraps: ['Yes, they are still sleeping and brushing teeth.', 'No, they don’t sleep every night.', 'They woke up at seven yesterday morning.'],
    qTraps: ['Did the kids sleep well last night?', 'When do the kids usually wake up?', 'Why are the kids brushing their teeth?'],
    tip: 'or 連接的選擇問句，不能只回 Yes / No，要直接說出是哪一種情況！' },
  { lv: 2, q: 'What would you do if you found a wallet on the school playground?', a: 'I would turn it in to the teacher’s office right away.',
    aTraps: ['I turned it in to the office yesterday.', 'Yes, I would find a wallet.', 'I am looking for my wallet right now.'],
    qTraps: ['What did you do when you found the wallet?', 'Where did you lose your wallet?', 'Whose wallet is on the playground?'],
    tip: '假設語氣 What would you do if...?，回答要用 I would + 原形動詞！' },
  { lv: 2, q: 'Why does the polar bear have such thick white fur?', a: 'Because it helps keep the bear warm and hide in the snow.',
    aTraps: ['Yes, it does. It lives in the Arctic.', 'It eats fish and seals every day.', 'It is much bigger than a dog.'],
    qTraps: ['What does the polar bear like to eat?', 'Where does the polar bear live?', 'Does the polar bear have white fur?'],
    tip: 'Why does...? 問科學或生活原因，回答通常用 Because...！' },
  { lv: 2, q: 'Do you prefer taking the high-speed rail or driving to Kaohsiung?', a: 'I prefer the high-speed rail because it’s faster and less tiring.',
    aTraps: ['Yes, I do. I go to Kaohsiung every year.', 'No, I don’t like driving in the rain.', 'We arrived in Kaohsiung at noon.'],
    qTraps: ['Did you take the high-speed rail to Kaohsiung?', 'How long does it take to get to Kaohsiung?', 'When will you leave for Kaohsiung?'],
    tip: 'Do you prefer A or B? 是偏好選擇題，要說明選哪一個與原因！' },
  { lv: 2, q: 'Who was the person standing next to your coach at the competition?', a: 'That was my uncle; he came all the way to cheer for me.',
    aTraps: ['It was held at the city stadium.', 'Yes, he was standing next to my coach.', 'He cheered very loudly yesterday.'],
    qTraps: ['Where was the competition held?', 'When did your uncle arrive?', 'Was your uncle standing next to your coach?'],
    tip: 'Who was...? 問「那是誰」，要回答人物身分（my uncle）！' },
  { lv: 2, q: 'Is there any milk left in the fridge for tomorrow’s cereal?', a: 'No, there isn’t. Let’s buy a new bottle after school.',
    aTraps: ['No, it isn’t. Let’s buy a new bottle.', 'No, there aren’t. Let’s buy a new bottle.', 'No, there doesn’t. Let’s buy a new bottle.'],
    qTraps: ['Are there any milk left in the fridge?', 'Do there any milk left in the fridge?', 'Is it any milk in the fridge?'],
    tip: 'Is there...?（milk 不可數單數）的否定簡答是 No, there isn’t.，不能用 it isn’t 或 there aren’t！' },
  { lv: 2, q: 'Are there enough chairs in the classroom for all the parents tonight?', a: 'Yes, there are. We brought six extra chairs from next door.',
    aTraps: ['Yes, they are. We brought six extra chairs.', 'Yes, there is. We brought six extra chairs.', 'Yes, we do. We brought six extra chairs.'],
    qTraps: ['Is there enough chairs in the classroom?', 'Do there enough chairs in the classroom?', 'Are they enough chairs in the classroom?'],
    tip: 'Are there...? 複數問句，肯定簡答固定用 Yes, there are.！' },
  { lv: 2, q: 'What did the weather report say about this coming weekend?', a: 'It said it will be cloudy on Saturday and sunny on Sunday.',
    aTraps: ['It says it was sunny last Saturday.', 'Yes, it did. It loves sunny weather.', 'I like riding my bike on weekends.'],
    qTraps: ['Do you like sunny weekends?', 'Was it cloudy last Saturday?', 'What are you going to do on Sunday?'],
    tip: 'What did the weather report say? 問氣象預報內容，用過去式 It said... 接預測！' },
  { lv: 2, q: 'Should we bring raincoats or just umbrellas to the hiking trail?', a: 'Raincoats are better because our hands will stay free.',
    aTraps: ['Yes, we should. Hiking is fun.', 'No, we shouldn’t bring umbrellas yesterday.', 'We went hiking last month with Dad.'],
    qTraps: ['Should we go hiking on Saturday?', 'Where is the best hiking trail?', 'Who forgot their raincoat yesterday?'],
    tip: 'Should we A or B? 問二選一建議，要說出哪個比較好並給理由！' },
  { lv: 2, q: 'How come you look so exhausted after only two periods of school?', a: 'I stayed up too late last night finishing my reading report.',
    aTraps: ['Yes, I look exhausted today.', 'I go to school at seven thirty.', 'Because I am very happy today.'],
    qTraps: ['When did you finish your reading report?', 'Are you feeling happy today?', 'What time do you go to school?'],
    tip: 'How come...? 的意思就是「為什麼」，要解釋原因！' },
  { lv: 2, q: 'Whose gloves are lying on the bench outside the music room?', a: 'They’re probably Kevin’s; he always forgets them after class.',
    aTraps: ['It’s probably Kevin’s; he forgets it.', 'Yes, they are lying on the bench.', 'He plays the violin in the music room.'],
    qTraps: ['Where is the music room?', 'Are those gloves lying on the bench?', 'What instrument does Kevin play?'],
    tip: 'gloves（手套）是成對複數，回答要用 They’re（而不是 It’s）！' },
  { lv: 2, q: 'Could you pass me the salt and pepper from the other end of the table?', a: 'Of course! Here you go—be careful, the soup is hot.',
    aTraps: ['Yes, I did. I passed it yesterday.', 'No, thank you. I don’t want any soup.', 'Yes, I like salt and pepper very much.'],
    qTraps: ['Did you pass me the salt yesterday?', 'Do you like spicy food?', 'Where did you buy the salt?'],
    tip: 'Could you pass me...? 是餐桌禮貌請求，回應要用 Of course! Here you go.！' },
  { lv: 2, q: 'What made you decide to join the robotics club this semester?', a: 'I’ve always been curious about how robots move and think.',
    aTraps: ['Yes, I joined the robotics club.', 'It meets every Wednesday afternoon.', 'My robot is red and silver.'],
    qTraps: ['When does the robotics club meet?', 'What color is your robot?', 'Did you join the robotics club?'],
    tip: 'What made you decide...? 問「是什麼讓你決定」，要說明動機或興趣！' },
  { lv: 2, q: 'I didn’t catch the homework page number. Could you repeat it, please?', a: 'Sure! We need to finish pages forty-two and forty-three.',
    aTraps: ['Yes, I caught the ball quickly.', 'No, I don’t like doing homework.', 'It is on the teacher’s desk.'],
    qTraps: ['Where is the homework sheet?', 'Did you catch the bus this morning?', 'Do you have a lot of homework today?'],
    tip: 'didn’t catch 在這裡是「沒聽清楚」，對方請求重複時要再唸一次頁碼！' },
  { lv: 2, q: 'Has the bus to the zoo already left, or do we still have time?', a: 'We still have ten minutes, so let’s walk quickly to the stop.',
    aTraps: ['Yes, it has already left ten minutes ago.', 'No, it doesn’t go to the zoo.', 'I took the bus to the zoo last week.'],
    qTraps: ['How much is the bus ticket to the zoo?', 'Did you enjoy visiting the zoo?', 'Where is the bus stop?'],
    tip: '選擇問句 A or B 不能直接回 Yes / No，要直接說目前還有多少時間！' },
  { lv: 2, q: 'She never forgets to water the classroom plants before leaving, does she?', a: 'No, she never does. She takes great care of them.',
    aTraps: ['Yes, she never does. She takes great care of them.', 'No, she doesn’t never. She cares for them.', 'Yes, she is. She takes great care of them.'],
    qTraps: ['She always forgets to water the plants, doesn’t she?', 'She doesn’t forget to water the plants, isn’t she?', 'She forgot to water the plants, didn’t she?'],
    tip: '關鍵陷阱！事實是「她從不忘記（不會忘記）」，英文要用 No, she never does.！' }
];

/* ==================== 擴充 Vic 進階長對話（+170 組＝總計 205 組 / 410 種雙向變化） ==================== */
(function () {
  const list = window.EN_DIALOGUE;
  const seenQ = new Set(list.map(x => x.q));
  function push(obj) {
    if (!seenQ.has(obj.q) && new Set([obj.a, ...obj.aTraps]).size === 4 && new Set([obj.q, ...obj.qTraps]).size === 4) {
      seenQ.add(obj.q);
      list.push(obj);
    }
  }

  // ==================== lv 1 擴充：更多簡單日常問答（+40 組＝總計 70 組 / 140 種雙向變化） ====================
  const LV1_DO_LIKE = [
    ['strawberries', 'Yes, I do.', 'No, I don’t.'],
    ['ice cream', 'Yes, I do.', 'No, I don’t.'],
    ['carrots', 'No, I don’t.', 'Yes, I do.'],
    ['noodles', 'Yes, I do.', 'No, I don’t.'],
    ['chocolate', 'Yes, I do.', 'No, I don’t.'],
    ['broccoli', 'No, I don’t.', 'Yes, I do.'],
    ['dinosaurs', 'Yes, I do.', 'No, I don’t.'],
    ['rainy days', 'No, I don’t.', 'Yes, I do.'],
    ['robots', 'Yes, I do.', 'No, I don’t.'],
    ['spiders', 'No, I don’t.', 'Yes, I do.']
  ];
  LV1_DO_LIKE.forEach(([thing, ans]) => {
    const isYes = ans.startsWith('Yes');
    push({
      lv: 1,
      q: `Do you like ${thing}?`,
      a: ans,
      aTraps: isYes
        ? ['Yes, I like.', 'Yes, I am.', 'Yes, it is.']
        : ['No, I not like.', 'No, I am not.', 'No, it isn’t.'],
      qTraps: [`Are you like ${thing}?`, `Is you like ${thing}?`, `Can you like ${thing}?`],
      tip: `Do you like...? 問句簡答要用 ${ans}，不能說 Yes, I like.！`
    });
  });

  const LV1_CAN = [
    ['ride a bike', true], ['draw a cat', true], ['fly a kite', true], ['count to ten', true],
    ['clap your hands', true], ['cook a big cake', false], ['drive a bus', false], ['breathe underwater', false],
    ['touch the ceiling', false], ['hop on one foot', true]
  ];
  LV1_CAN.forEach(([act, yes]) => {
    push({
      lv: 1,
      q: `Can you ${act}?`,
      a: yes ? 'Yes, I can.' : 'No, I can’t.',
      aTraps: yes
        ? ['Yes, I do.', 'Yes, I am.', 'Yes, it can.']
        : ['No, I don’t.', 'No, I am not.', 'No, I not can.'],
      qTraps: [`Do you can ${act}?`, `Are you ${act}?`, `Is you ${act}?`],
      tip: `Can you...? 問能力，簡答固定用 ${yes ? 'Yes, I can.' : 'No, I can’t.'}！`
    });
  });

  const LV1_ARE_YOU = [
    ['ready', true], ['tired', false], ['thirsty', true], ['scared', false],
    ['excited', true], ['cold', false], ['kind', true], ['tall', false],
    ['fast', true], ['noisy', false]
  ];
  LV1_ARE_YOU.forEach(([adj, yes]) => {
    push({
      lv: 1,
      q: `Are you ${adj}?`,
      a: yes ? 'Yes, I am.' : 'No, I’m not.',
      aTraps: yes
        ? ['Yes, I do.', 'Yes, I can.', 'Yes, you are.']
        : ['No, I don’t.', 'No, I can’t.', 'No, I not.'],
      qTraps: [`Do you ${adj}?`, `Can you ${adj}?`, `Is you ${adj}?`],
      tip: `be 動詞 Are you...? 問句，回答要用 ${yes ? 'Yes, I am.' : 'No, I’m not.'}！`
    });
  });

  const LV1_COLORS = [
    ['grass', 'green'], ['snow', 'white'], ['the sun', 'yellow'], ['a strawberry', 'red'],
    ['an orange', 'orange'], ['a grape', 'purple'], ['coal', 'black'], ['a flamingo', 'pink'],
    ['a panda', 'black and white'], ['a lemon', 'yellow']
  ];
  LV1_COLORS.forEach(([obj, col]) => {
    push({
      lv: 1,
      q: `What color is ${obj}?`,
      a: `It is ${col}.`,
      aTraps: ['Yes, it is.', 'No, it isn’t.', 'I am six years old.'],
      qTraps: [`Is ${obj} ${col}?`, `Where is ${obj}?`, `How old is ${obj}?`],
      tip: `What color...? 問顏色，不能回答 Yes / No，要說出顏色 ${col}！`
    });
  });

  // 1. Does + 第三人稱習慣長問句（24 題）
  const PEOPLE_HE = [
    ['your brother', 'he', 'his', 'your sister'],
    ['your uncle', 'he', 'his', 'your aunt'],
    ['David', 'he', 'his', 'Emily'],
    ['Mr. Chen', 'he', 'his', 'Mrs. Chen']
  ];
  const PEOPLE_SHE = [
    ['your sister', 'she', 'her', 'your brother'],
    ['your aunt', 'she', 'her', 'your uncle'],
    ['Sophia', 'she', 'her', 'Lucas'],
    ['Ms. Lin', 'she', 'her', 'Mr. Lin']
  ];
  const HABITS = [
    ['practice the violin', 'practices', 'before going to bed', 'He/She loves music.'],
    ['walk to the library', 'walks', 'every Wednesday afternoon', 'Reading is a favorite hobby.'],
    ['jog around the park', 'jogs', 'at six in the morning', 'Exercising keeps the body strong.'],
    ['bake chocolate cookies', 'bakes', 'on rainy weekends', 'They smell delicious!'],
    ['water the balcony flowers', 'waters', 'before leaving for school', 'The flowers look very healthy.'],
    ['pack lunch at home', 'packs', 'every weekday morning', 'Homemade lunch is healthy and tasty.']
  ];
  [...PEOPLE_HE, ...PEOPLE_SHE].forEach(([subj, pro, poss, opp], pi) => {
    const [base, sForm, timeStr, extra] = HABITS[pi % HABITS.length];
    const [b2, s2, t2] = HABITS[(pi + 2) % HABITS.length];
    const [b3, s3, t3] = HABITS[(pi + 4) % HABITS.length];
    [[base, sForm, timeStr], [b2, s2, t2], [b3, s3, t3]].forEach(([vb, vs, tm], hi) => {
      const isYes = hi % 2 === 0;
      const capPro = pro[0].toUpperCase() + pro.slice(1);
      push({
        lv: 2,
        q: `Does ${subj} ${vb} ${tm}?`,
        a: isYes
          ? `Yes, ${pro} does. ${capPro} always enjoys doing it.`
          : `No, ${pro} doesn’t. ${capPro} usually takes a break then.`,
        aTraps: isYes
          ? [`Yes, ${pro} ${vs}. ${capPro} always enjoys doing it.`, `Yes, ${pro} do. ${capPro} always enjoys doing it.`, `Yes, ${pro} is. ${capPro} always enjoys doing it.`]
          : [`No, ${pro} don’t. ${capPro} usually takes a break then.`, `No, ${pro} isn’t. ${capPro} usually takes a break then.`, `No, ${pro} didn’t. ${capPro} usually takes a break then.`],
        qTraps: [
          `Do ${subj} ${vb} ${tm}?`,
          `Is ${subj} ${vb} ${tm}?`,
          `Does ${opp} ${vb} ${tm}?`
        ],
        tip: `第三人稱單數 ${subj} 用 Does 問，簡答要用 ${isYes ? `Yes, ${pro} does.` : `No, ${pro} doesn’t.`}！`
      });
    });
  });

  // 2. Did + 過去式長對話（20 題）
  const PAST_EVENTS = [
    ['visit the night market', 'visited', 'last Friday evening'],
    ['clean the science lab', 'cleaned', 'after yesterday’s class'],
    ['build a robot model', 'built', 'during the winter break'],
    ['bring enough sandwiches', 'brought', 'for the picnic yesterday'],
    ['finish the history project', 'finished', 'before the deadline'],
    ['climb the mountain trail', 'climbed', 'last Sunday morning'],
    ['attend the school concert', 'attended', 'two nights ago'],
    ['write the thank-you cards', 'wrote', 'before leaving school'],
    ['check the weather report', 'checked', 'before going camping'],
    ['buy fresh strawberries', 'bought', 'at the morning market']
  ];
  const PAST_SUBJ = [
    ['you and your brother', 'we', 'We', 'I'],
    ['Mia and Leo', 'they', 'They', 'we']
  ];
  PAST_EVENTS.forEach(([base, past, tm], ei) => {
    PAST_SUBJ.forEach(([subj, pro, cap, trapPro]) => {
      const yes = (ei + (pro === 'we' ? 0 : 1)) % 2 === 0;
      push({
        lv: 2,
        q: `Did ${subj} ${base} ${tm}?`,
        a: yes
          ? `Yes, ${pro} did. Everything went very smoothly!`
          : `No, ${pro} didn’t. ${cap} ran out of time.`,
        aTraps: yes
          ? [`Yes, ${pro} ${past}. Everything went very smoothly!`, `Yes, ${pro} do. Everything went very smoothly!`, `Yes, ${trapPro} did. Everything went very smoothly!`]
          : [`No, ${pro} don’t. ${cap} ran out of time.`, `No, ${pro} weren’t. ${cap} ran out of time.`, `No, ${trapPro} didn’t. ${cap} ran out of time.`],
        qTraps: [
          `Do ${subj} ${base} ${tm}?`,
          `Did ${subj} ${past} ${tm}?`,
          `Were ${subj} ${base} ${tm}?`
        ],
        tip: `過去式 Did ${subj}... 問句，後面接原形動詞，簡答要用 ${yes ? `Yes, ${pro} did.` : `No, ${pro} didn’t.`}！`
      });
    });
  });

  // 3. Have you ever / Has ... ever 現在完成式經驗問答（20 題）
  const EXP = [
    ['ridden a high-speed train by yourself', 'ride', 'It was super exciting!'],
    ['baked a birthday cake from scratch', 'bake', 'It tasted really delicious!'],
    ['slept in a tent under the stars', 'sleep', 'We heard crickets all night!'],
    ['seen a bright rainbow after a typhoon', 'see', 'The sky looked magical!'],
    ['swum in the ocean at Kenting', 'swim', 'The water was crystal clear!'],
    ['missed the school bus in the morning', 'miss', 'Mom had to drive me quickly!'],
    ['forgotten your homework at home', 'forget', 'The teacher gave me a gentle reminder.'],
    ['learned to play a song on the ukulele', 'learn', 'It took me about two weeks!'],
    ['flown a giant kite on the beach', 'fly', 'The wind was really strong!'],
    ['visited an astronomy museum at night', 'visit', 'We watched the planets through a telescope!']
  ];
  EXP.forEach(([pp, base, detail], i) => {
    const yes = i % 2 === 0;
    push({
      lv: 2,
      q: `Have you ever ${pp}?`,
      a: yes ? `Yes, I have. ${detail}` : `No, I haven’t. I really hope to try it someday!`,
      aTraps: yes
        ? [`Yes, I did. ${detail}`, `Yes, I do. ${detail}`, `Yes, I am. ${detail}`]
        : [`No, I didn’t. I really hope to try it someday!`, `No, I don’t. I really hope to try it someday!`, `No, I’m not. I really hope to try it someday!`],
      qTraps: [
        `Did you ever ${pp}?`,
        `Do you ever ${pp}?`,
        `Have you ever ${base}?`
      ],
      tip: `Have you ever + 過去分詞 問「曾經做過嗎」，簡答固定用 ${yes ? 'Yes, I have.' : 'No, I haven’t.'}！`
    });
    const who = i % 2 === 0 ? ['your best friend', 'she', 'She', 'he'] : ['your cousin', 'he', 'He', 'she'];
    push({
      lv: 2,
      q: `Has ${who[0]} ever ${pp}?`,
      a: !yes ? `Yes, ${who[1]} has. ${detail}` : `No, ${who[1]} hasn’t. Maybe we can do it together!`,
      aTraps: !yes
        ? [`Yes, ${who[1]} did. ${detail}`, `Yes, ${who[1]} does. ${detail}`, `Yes, ${who[3]} has. ${detail}`]
        : [`No, ${who[1]} doesn’t. Maybe we can do it together!`, `No, ${who[1]} didn’t. Maybe we can do it together!`, `No, ${who[3]} hasn’t. Maybe we can do it together!`],
      qTraps: [
        `Have ${who[0]} ever ${pp}?`,
        `Did ${who[0]} ever ${pp}?`,
        `Has ${who[0]} ever ${base}?`
      ],
      tip: `單數主詞 ${who[0]} 配 Has，簡答要用 ${!yes ? `Yes, ${who[1]} has.` : `No, ${who[1]} hasn’t.`}！`
    });
  });

  // 4. How long did it take...?（16 題）
  const TAKE_LIST = [
    ['to finish that thick storybook', 'about four days'],
    ['to walk from the station to the museum', 'almost twenty minutes'],
    ['to bake those soft banana muffins', 'around forty minutes'],
    ['to solve the hardest math puzzle', 'nearly half an hour'],
    ['to clean your messy bedroom yesterday', 'about an hour and a half'],
    ['to assemble the giant castle blocks', 'two whole afternoons'],
    ['to fly from Taipei to Tokyo', 'about three hours'],
    ['to paint the classroom banner', 'almost fifty minutes'],
    ['to learn how to ride a two-wheel bike', 'about three weeks'],
    ['to drive up to Sun Moon Lake', 'nearly three and a half hours'],
    ['to practice the school play song', 'over forty minutes'],
    ['to wait for the bus in the rain', 'about fifteen minutes'],
    ['to wash all the dishes after dinner', 'twenty minutes'],
    ['to pack your backpack for the trip', 'about half an hour'],
    ['to hike to the top of the hill', 'roughly an hour'],
    ['to decorate the Christmas tree', 'almost two hours']
  ];
  TAKE_LIST.forEach(([act, dur]) => {
    push({
      lv: 2,
      q: `How long did it take you ${act}?`,
      a: `It took me ${dur} to get it done.`,
      aTraps: [
        `It takes me ${dur} yesterday.`,
        `Yes, it did. I finished it at seven.`,
        `I started doing it at three o’clock.`
      ],
      qTraps: [
        `What time did you start ${act}?`,
        `How often do you try ${act}?`,
        `Did it take you a long time ${act}?`
      ],
      tip: 'How long did it take? 問「花了多久」，要用過去式 It took me + 時間！'
    });
  });

  // 5. How often...? 頻率問答（16 題）
  const FREQ_LIST = [
    ['you', 'visit the public library', 'I go there twice a week after school.', 'I went there for two hours.'],
    ['your dad', 'go jogging by the river', 'He goes three times a week in the morning.', 'He jogged for forty minutes.'],
    ['your class', 'have English speaking club', 'We have it every Tuesday and Thursday.', 'We started it at two o’clock.'],
    ['you', 'change your toothbrush', 'I replace it once every three months.', 'I brushed for three minutes.'],
    ['your mom', 'water the potted plants', 'She waters them every other day.', 'She watered them at six.'],
    ['you', 'practice multiplication tables', 'I review them for ten minutes every day.', 'Yes, I do every day.'],
    ['your sister', 'take piano lessons', 'She takes lessons once a week on Saturdays.', 'She practiced for an hour.'],
    ['the school', 'hold a fire safety drill', 'It holds one twice every semester.', 'It lasted fifteen minutes.'],
    ['you', 'clean out your school desk', 'I organize it every Friday afternoon.', 'I cleaned it for ten minutes.'],
    ['your family', 'go hiking on the weekend', 'We go about twice a month.', 'We hiked for three hours.'],
    ['your brother', 'play badminton with friends', 'He plays four times a week after class.', 'He played until five o’clock.'],
    ['you', 'eat fresh fruit after dinner', 'I eat some almost every single night.', 'Yes, I ate an apple.'],
    ['your teacher', 'give a spelling quiz', 'She gives one every Monday morning.', 'It takes about ten minutes.'],
    ['your dog', 'get a warm bath', 'It gets a bath once every two weeks.', 'It took thirty minutes.'],
    ['you', 'read English storybooks aloud', 'I read aloud three evenings a week.', 'I read for twenty minutes yesterday.'],
    ['your grandpa', 'play chess with his neighbors', 'He plays almost every afternoon.', 'He played until sunset yesterday.']
  ];
  FREQ_LIST.forEach(([subj, act, ans, trapDur]) => {
    const isDo = (subj === 'you' || subj === 'your family');
    const aux = isDo ? 'do' : 'does';
    const wrongAux = isDo ? 'does' : 'do';
    push({
      lv: 2,
      q: `How often ${aux} ${subj} ${act}?`,
      a: ans,
      aTraps: [
        trapDur,
        `Yes, I ${isDo ? 'do' : 'does'}. That’s a great habit.`,
        `At the park near our neighborhood.`
      ],
      qTraps: [
        `How long ${aux} ${subj} ${act}?`,
        `How often ${wrongAux} ${subj} ${act}?`,
        `Where ${aux} ${subj} ${act}?`
      ],
      tip: 'How often 問「頻率（多久一次）」，回答要包含次數如 twice a week / every day！'
    });
  });

  // 6. Would you mind...? 禮貌反問陷阱（14 題）
  const MIND_LIST = [
    ['opening the classroom window for fresh air', 'open it right away'],
    ['speaking a little louder during the report', 'speak more clearly'],
    ['holding the elevator door for one second', 'hold it for you'],
    ['moving your chair slightly to the left', 'slide over a bit'],
    ['checking my spelling on this paragraph', 'take a quick look'],
    ['sharing your colored markers with me', 'pass them over now'],
    ['helping me erase the whiteboard after class', 'help you clean it'],
    ['waiting five minutes while I tie my shoes', 'wait right here'],
    ['turning off the hallway light when you leave', 'turn it off'],
    ['lending me your ruler for this math chart', 'hand it to you'],
    ['repeating the last sentence of the story', 'read it again'],
    ['keeping your voice down in the library', 'whisper quietly'],
    ['taking a group photo for our class team', 'snap one now'],
    ['putting the returned books back on the cart', 'place them there']
  ];
  MIND_LIST.forEach(([req, okAct]) => {
    push({
      lv: 2,
      q: `Would you mind ${req}?`,
      a: `Not at all! I’ll ${okAct}.`,
      aTraps: [
        `Yes, I do mind! I’ll ${okAct}.`,
        `Yes, I mind to ${okAct}.`,
        `No, I don’t want to ${okAct}.`
      ],
      qTraps: [
        `Do you mind to ${req}?`,
        `Would you like ${req}?`,
        `Are you mind ${req}?`
      ],
      tip: '超級陷阱！Would you mind...?（你介意嗎）想答應幫忙要說 Not at all! / Of course not!（一點也不介意）！'
    });
  });

  // 7. 附加問句極性陷阱（18 題）
  const TAGS = [
    ['You haven’t turned in your report yet, have you?', 'No, I haven’t. I’ll finish it tonight.', 'Yes, I haven’t. I’ll finish it tonight.', 'No, I didn’t. I’ll finish it tonight.', 'No, I don’t. I’ll finish it tonight.', 'You haven’t turned in your report yet, do you?', 'You didn’t turn in your report yet, have you?', 'You haven’t turned in your report yet, are you?'],
    ['Tom didn’t break the glass vase, did he?', 'No, he didn’t. It was the wind.', 'Yes, he didn’t. It was the wind.', 'No, he wasn’t. It was the wind.', 'No, he doesn’t. It was the wind.', 'Tom didn’t break the glass vase, does he?', 'Tom wasn’t break the glass vase, was he?', 'Tom didn’t break the glass vase, didn’t he?'],
    ['Emily can’t swim in deep water yet, can she?', 'No, she can’t. She’s still practicing.', 'Yes, she can’t. She’s still practicing.', 'No, she doesn’t. She’s still practicing.', 'No, she isn’t. She’s still practicing.', 'Emily can’t swim in deep water yet, does she?', 'Emily can’t swim in deep water yet, can’t she?', 'Emily isn’t swim in deep water yet, is she?'],
    ['Your neighbors aren’t moving away next month, are they?', 'No, they aren’t. They decided to stay.', 'Yes, they aren’t. They decided to stay.', 'No, they don’t. They decided to stay.', 'No, they haven’t. They decided to stay.', 'Your neighbors aren’t moving away, do they?', 'Your neighbors don’t moving away, are they?', 'Your neighbors aren’t moving away, aren’t they?'],
    ['The movie won’t start until seven thirty, will it?', 'No, it won’t. We still have plenty of time.', 'Yes, it won’t. We still have plenty of time.', 'No, it doesn’t. We still have plenty of time.', 'No, it isn’t. We still have plenty of time.', 'The movie won’t start until seven thirty, does it?', 'The movie doesn’t start until seven thirty, will it?', 'The movie won’t start until seven thirty, won’t it?'],
    ['Ben doesn’t eat spicy noodles, does he?', 'No, he doesn’t. He prefers mild soup.', 'Yes, he doesn’t. He prefers mild soup.', 'No, he isn’t. He prefers mild soup.', 'No, he don’t. He prefers mild soup.', 'Ben doesn’t eat spicy noodles, doesn’t he?', 'Ben isn’t eat spicy noodles, is he?', 'Ben don’t eat spicy noodles, do he?'],
    ['Your dad loves fixing old clocks, doesn’t he?', 'Yes, he does. He has a whole toolbox.', 'Yes, he is. He has a whole toolbox.', 'Yes, he do. He has a whole toolbox.', 'No, he does. He has a whole toolbox.', 'Your dad loves fixing old clocks, does he?', 'Your dad loves fixing old clocks, isn’t he?', 'Your dad love fixing old clocks, don’t he?'],
    ['We should recycle all these glass bottles, shouldn’t we?', 'Yes, we should. Let’s rinse them first.', 'Yes, we do. Let’s rinse them first.', 'Yes, we will. Let’s rinse them first.', 'No, we should. Let’s rinse them first.', 'We should recycle these bottles, don’t we?', 'We should recycle these bottles, should we?', 'We should recycle these bottles, aren’t we?'],
    ['The puppies were playing in the garden, weren’t they?', 'Yes, they were. They looked so cheerful.', 'Yes, they did. They looked so cheerful.', 'Yes, they are. They looked so cheerful.', 'Yes, they was. They looked so cheerful.', 'The puppies were playing in the garden, didn’t they?', 'The puppies were playing in the garden, wasn’t they?', 'The puppies were playing in the garden, were they?'],
    ['Sarah has already finished her painting, hasn’t she?', 'Yes, she has. It looks absolutely amazing!', 'Yes, she does. It looks absolutely amazing!', 'Yes, she did. It looks absolutely amazing!', 'Yes, she is. It looks absolutely amazing!', 'Sarah has already finished her painting, doesn’t she?', 'Sarah has already finished her painting, didn’t she?', 'Sarah have already finished her painting, hasn’t she?'],
    ['That tall bridge looks scary at night, doesn’t it?', 'Yes, it does. It lights up brightly though.', 'Yes, it is. It lights up brightly though.', 'Yes, it look. It lights up brightly though.', 'Yes, it did. It lights up brightly though.', 'That tall bridge looks scary at night, isn’t it?', 'That tall bridge looks scary at night, does it?', 'That tall bridge look scary at night, don’t it?'],
    ['You’ll remember to lock the front door, won’t you?', 'Yes, I will. Don’t worry about it!', 'Yes, I do. Don’t worry about it!', 'Yes, I am. Don’t worry about it!', 'Yes, I would. Don’t worry about it!', 'You’ll remember to lock the door, don’t you?', 'You’ll remember to lock the door, will you?', 'You’ll remember to lock the door, aren’t you?'],
    ['Kevin never skips breakfast before school, does he?', 'No, he never does. He eats toast and eggs.', 'Yes, he never does. He eats toast and eggs.', 'No, he isn’t. He eats toast and eggs.', 'No, he doesn’t never. He eats toast and eggs.', 'Kevin never skips breakfast, doesn’t he?', 'Kevin never skips breakfast, is he?', 'Kevin always skips breakfast, does he?'],
    ['There isn’t enough sugar for the cake, is there?', 'No, there isn’t. I’ll grab a bag downstairs.', 'Yes, there isn’t. I’ll grab a bag downstairs.', 'No, it isn’t. I’ll grab a bag downstairs.', 'No, there aren’t. I’ll grab a bag downstairs.', 'There isn’t enough sugar, isn’t there?', 'There aren’t enough sugar, are there?', 'There isn’t enough sugar, is it?'],
    ['Those red shoes were too tight for you, weren’t they?', 'Yes, they were. I need one size bigger.', 'Yes, it was. I need one size bigger.', 'Yes, they did. I need one size bigger.', 'Yes, they are. I need one size bigger.', 'Those red shoes were too tight, wasn’t it?', 'Those red shoes were too tight, didn’t they?', 'Those red shoes were too tight, were they?'],
    ['I’m right about the meeting time, aren’t I?', 'Yes, you are. It starts at half past three.', 'Yes, you do. It starts at half past three.', 'Yes, I am. It starts at half past three.', 'Yes, you were. It starts at half past three.', 'I’m right about the meeting time, am I?', 'I’m right about the meeting time, don’t I?', 'I’m right about the meeting time, isn’t I?'],
    ['Nobody forgot to bring a water bottle, did they?', 'No, everyone remembered to bring one!', 'Yes, nobody forgot to bring one!', 'No, everyone didn’t bring one!', 'Yes, everyone didn’t forget one!', 'Nobody forgot a water bottle, didn’t they?', 'Nobody forgot a water bottle, does they?', 'Nobody forgot a water bottle, were they?'],
    ['You’ve been to Taroko Gorge before, haven’t you?', 'Yes, I have. The marble cliffs were breathtaking.', 'Yes, I did. The marble cliffs were breathtaking.', 'Yes, I do. The marble cliffs were breathtaking.', 'Yes, I was. The marble cliffs were breathtaking.', 'You’ve been to Taroko Gorge before, didn’t you?', 'You’ve been to Taroko Gorge before, have you?', 'You’ve been to Taroko Gorge before, aren’t you?']
  ];
  TAGS.forEach(([q, a, t1, t2, t3, q1, q2, q3]) => {
    push({
      lv: 2, q, a, aTraps: [t1, t2, t3], qTraps: [q1, q2, q3],
      tip: '注意附加問句的助動詞／be 動詞與事實一致性（No 配否定，Yes 配肯定）！'
    });
  });

  // 8. Which / Prefer 二選一比較題（16 題）
  const CHOICES = [
    ['season', 'spring', 'autumn', 'because the weather is cool and the leaves turn orange'],
    ['transport', 'taking the MRT', 'riding a bike', 'because it is faster during rush hour'],
    ['lunch', 'beef noodle soup', 'fried rice', 'because it keeps me warm on chilly days'],
    ['activity', 'painting watercolors', 'playing chess', 'because I enjoy quiet creative games'],
    ['snack', 'strawberry yogurt', 'cheese crackers', 'because it tastes fresh and healthy'],
    ['pet', 'a playful puppy', 'a quiet goldfish', 'because I love taking walks outside'],
    ['book', 'fantasy adventures', 'space encyclopedias', 'because I love learning real facts about stars'],
    ['weather', 'sunny breezes', 'gentle rain', 'because I can go outside to play soccer'],
    ['drink', 'warm soy milk', 'fresh orange juice', 'because it gives me lots of vitamins'],
    ['seat', 'the window seat', 'the aisle seat', 'because I like watching the clouds outside'],
    ['game', 'hide-and-seek', 'dodgeball', 'because everyone runs and laughs together'],
    ['trip', 'a mountain cabin', 'a sunny beach', 'because I enjoy building sandcastles'],
    ['instrument', 'the acoustic guitar', 'the bright flute', 'because I can sing along while playing'],
    ['dessert', 'mango shaved ice', 'chocolate pudding', 'because it feels so refreshing in summer'],
    ['club', 'the robotics club', 'the drama club', 'because I want to build smart machines'],
    ['time', 'early morning', 'quiet evening', 'because my mind feels fresh and focused']
  ];
  CHOICES.forEach(([cat, a1, a2, reason], i) => {
    const pick = i % 2 === 0 ? a1 : a2;
    push({
      lv: 2,
      q: `Which ${cat} do you prefer, ${a1} or ${a2}?`,
      a: `I prefer ${pick} ${reason}.`,
      aTraps: [
        `Yes, I do. I really like ${a1}.`,
        `No, I don’t prefer ${a2}.`,
        `Yes, I prefer both of them.`
      ],
      qTraps: [
        `Do you like ${pick}?`,
        `What color is ${pick}?`,
        `When did you choose ${pick}?`
      ],
      tip: 'Which... A or B? 是二選一問句，不能回答 Yes / No，要直接說出選擇與理由！'
    });
  });

  // 9. What would you do if...? 假設語氣（14 題）
  const IF_LIST = [
    ['you saw a classmate drop their lunch tray', 'help them pick everything up right away'],
    ['you got separated from your parents in a mall', 'stay calm and ask a staff member for help'],
    ['you could fly anywhere for one whole day', 'visit the snowy mountains and see the clouds'],
    ['you found a stray puppy shivering in the rain', 'bring it to a dry spot and call an adult'],
    ['you forgot your umbrella during a heavy downpour', 'wait under the roof until it slows down'],
    ['you accidentally broke your friend’s favorite toy', 'apologize honestly and offer to help fix it'],
    ['you had a magical machine that stopped time', 'use it to take a peaceful afternoon nap'],
    ['you saw someone littering in the public park', 'politely remind them to use the trash bin'],
    ['you could talk to any animal for ten minutes', 'ask our neighbor’s cat what it dreams about'],
    ['you woke up late on the day of a big trip', 'pack the essentials quickly and hurry out'],
    ['you won a free ticket to any museum worldwide', 'choose the giant space and science museum'],
    ['you noticed a younger kid crying near the gate', 'ask kindly if they need help finding their teacher'],
    ['your favorite song started playing in a grocery store', 'smile and hum along quietly while shopping'],
    ['you had to cook dinner for your entire family', 'make warm vegetable pasta and fruit salad']
  ];
  IF_LIST.forEach(([cond, act]) => {
    push({
      lv: 2,
      q: `What would you do if ${cond}?`,
      a: `I would ${act}.`,
      aTraps: [
        `Yes, I would do that yesterday.`,
        `I did that at school last Monday.`,
        `I am doing it right now.`
      ],
      qTraps: [
        `What did you do when ${cond}?`,
        `Did you ${act} yesterday?`,
        `Where would you go if ${cond}?`
      ],
      tip: '假設語氣 What would you do if...? 回答要用 I would + 原形動詞！'
    });
  });

  // 10. Is there / Are there 存在句單複數陷阱（12 題）
  const THERE = [
    ['Is', 'any orange juice', 'in the refrigerator', 'No, there isn’t.', 'We drank the last glass this morning.', 'No, it isn’t.', 'No, there aren’t.', 'No, there doesn’t.', 'Are'],
    ['Are', 'any clean towels', 'in the bathroom cabinet', 'Yes, there are.', 'Mom folded them an hour ago.', 'Yes, they are.', 'Yes, there is.', 'Yes, we do.', 'Is'],
    ['Is', 'enough rice', 'in the rice cooker for dinner', 'Yes, there is.', 'There are three big bowls left.', 'Yes, it is.', 'Yes, there are.', 'Yes, there does.', 'Are'],
    ['Are', 'any extra pencils', 'inside your green pencil case', 'No, there aren’t.', 'I lent my spare ones to Leo.', 'No, they aren’t.', 'No, there isn’t.', 'No, I don’t.', 'Is'],
    ['Is', 'a convenience store', 'near the park entrance', 'Yes, there is.', 'It’s right across the crosswalk.', 'Yes, it is.', 'Yes, there are.', 'Yes, there do.', 'Are'],
    ['Are', 'many tourists', 'visiting the night market tonight', 'Yes, there are.', 'The street is packed with people!', 'Yes, they are.', 'Yes, there is.', 'Yes, there do.', 'Is'],
    ['Is', 'any homework', 'for our English class tomorrow', 'No, there isn’t.', 'The teacher let us rest after the quiz.', 'No, it isn’t.', 'No, there aren’t.', 'No, I don’t.', 'Are'],
    ['Are', 'two seats', 'available by the library window', 'No, there aren’t.', 'Only one chair is empty right now.', 'No, they aren’t.', 'No, there isn’t.', 'No, there don’t.', 'Is'],
    ['Is', 'some butter', 'on the kitchen counter for the toast', 'No, there isn’t.', 'I already put it back in the fridge.', 'No, it isn’t.', 'No, there aren’t.', 'No, there doesn’t.', 'Are'],
    ['Are', 'enough life jackets', 'on the ferry for everyone', 'Yes, there are.', 'They store them under every bench.', 'Yes, they are.', 'Yes, there is.', 'Yes, there do.', 'Is'],
    ['Is', 'a shortcut', 'from our classroom to the gym', 'Yes, there is.', 'Take the side stairs behind the stage.', 'Yes, it is.', 'Yes, there are.', 'Yes, there do.', 'Are'],
    ['Are', 'any ripe mangoes', 'left in the fruit basket', 'No, there aren’t.', 'We used them all to make shaved ice.', 'No, they aren’t.', 'No, there isn’t.', 'No, we don’t.', 'Is']
  ];
  THERE.forEach(([be, item, place, ans, detail, t1, t2, t3, wrongBe]) => {
    push({
      lv: 2,
      q: `${be} there ${item} ${place}?`,
      a: `${ans} ${detail}`,
      aTraps: [`${t1} ${detail}`, `${t2} ${detail}`, `${t3} ${detail}`],
      qTraps: [
        `${wrongBe} there ${item} ${place}?`,
        `${be === 'Is' ? 'Does' : 'Do'} there ${item} ${place}?`,
        `${be} ${be === 'Is' ? 'it' : 'they'} ${item} ${place}?`
      ],
      tip: `${be} there...? 存在句問答必須用 ${ans}（不可誤用 it / they 或單複數顛倒）！`
    });
  });
})();
