'use strict';
window.demoData = {
 clients: Array.from({length:24},(_,i)=>({id:'DEMO-C'+String(i+1).padStart(3,'0'),name:['Алексей Примеров','Мария Демо','Иван Образцов','Анна Тестова','Павел Макетов','Елена Условная','Денис Пример','Ольга Демо'][i%8]+(i>=8?' '+(Math.floor(i/8)+1):''),email:'client'+(i+1)+'@example.invalid',brand:['Demo One','Demo Two','Demo Three'][i%3],status:['Активен','На проверке','Не входил','Активен','Активен','Ограничен'][i%6],balance:((i*317+120)%4200)+.50,date:String(1+i%8).padStart(2,'0')+'.12.2026'})),
 transactions:Array.from({length:32},(_,i)=>({id:'DEMO-T'+String(i+1).padStart(3,'0'),client:i%24,type:['Покупка','Пополнение','Вывод','Перевод','Комиссия'][i%5],amount:(i*19+12)+.75,status:['Успешно','В обработке','Отклонено','Успешно'][i%4],time:String(9+i%10).padStart(2,'0')+':'+String(i*7%60).padStart(2,'0'),date:String(8-i%7).padStart(2,'0')+'.12.2026'})),
 brands:[{name:'Demo One',clients:12,status:'Активен'},{name:'Demo Two',clients:8,status:'Активен'},{name:'Demo Three',clients:4,status:'На проверке'}],
 team:[
 {id:'s1',name:'Александр Дёмин',email:'owner@example.invalid',role:'owner',way:'Ключ',keys:['MacBook','iPhone'],brands:['Demo One'],self:true},
 {id:'s2',name:'Мария Примерова',email:'manager@example.invalid',role:'manager',way:'Ключ',keys:['Windows'],brands:['Demo Two','Demo Three'],telegram:'@demo_manager'},
 {id:'s3',name:'Иван Макетов',email:'admin@example.invalid',role:'admin',way:'Ключ',keys:['MacBook']},
 {id:'s4',name:'Анна Тестова',email:'supportlead@example.invalid',role:'lead',way:'Ключ',keys:['Windows']},
 {id:'s5',name:'Павел Образцов',email:'support@example.invalid',role:'support',way:'Почта',keys:[],sent:true},
 {id:'s6',name:'Елена Демо',email:'qa@example.invalid',role:'tester',way:'Ключ',keys:[]},
 {id:'s7',name:'Олег Примеров',email:'analyst@example.invalid',role:'r1',way:'Ключ',keys:['iPhone']},
 {id:'s8',name:'Наталья Макетова',email:'warehouse@example.invalid',role:'warehouse',way:'Ключ',keys:['Windows'],city:'Москва'},
 {id:'s9',name:'Дмитрий Демо',email:'former@example.invalid',role:'operator',way:'Ключ',keys:[],disabled:true,disabledDate:'08.12.2026'}
 ],
 tickets:[{id:'DEMO-S001',name:'Вопрос по карте',client:0,status:'Открыт',text:'Тестовое обращение о состоянии карты.'},{id:'DEMO-S002',name:'Вопрос по пополнению',client:1,status:'В работе',text:'Демонстрационное обращение о пополнении.'},{id:'DEMO-S003',name:'Общие вопросы',client:2,status:'Закрыт',text:'Пример завершённого обращения.'}]
};