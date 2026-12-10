// express module 불러오기
const express = require('express');
// 라우터 생성
const router = express.Router();
// 라우팅 설정
router.route('/reg')
.get((req,res)=>{
    res.render('register')
})
.post(async(req, res)=>{
    // post data 가져오기
    const {userid, passwd, name, email} = req.body;
    if(!userid || !passwd|| !name|| !email) {
        return res.status(400).send('필수값이 입력되지 않았습니다.');
    }
    //mysql 연결 불러오기
    let dbConn = require('../db/dbConnect');
    //사용자 존재 여부 조회
    try{
        let sql = `select * from user where userid=?`; // [기말과제 추가]
        let [rows] = await dbConn.query(sql, [userid]); // [기말과제 추가]
        if(rows.length > 0) {
            console.error('중복 아이디');
            return res.render('register_res', {error: true, msg: '이미 사용중인 아이디 입니다.'});
        }
    } catch(err) {
        console.error('쿼리 실행 오류:', err);
        console.error('오류 코드:', err.code);
        console.error('오류 메시지:', err.sqlMessage);

        return res.status(400).send('쿼리 실행 오류');
    }
    // 사용자 추가
    try{
        let sql = `insert into user values(?, PASSWORD(?), ?, ?, NOW())`; // [기말과제 추가]
        let [results] = await dbConn.query(sql, [userid, passwd, name, email]); // [기말과제 추가]
        console.log('사용자 등록 성공:', results);
        return res.render('register_res', {error: false, name: name});
    } catch(err) {
        console.error('쿼리 실행 오류:', err);
        console.error('오류 코드:', err.code);
        console.error('오류 메시지:', err.sqlMessage);

        return res.status(400).send('쿼리 실행 오류');
    }
});

router.route('/login')
.get((req,res)=>{
    res.render('login')
})
.post(async(req, res)=>{
    // post data 가져오기
    const {userid, passwd} = req.body;
    if(!userid || !passwd) {
        return res.status(400).send('필수값이 입력되지 않았습니다.');
    }
    //mysql 연결 불러오기
    let dbConn = require('../db/dbConnect');
    //사용자 존재 여부 조회
    try{
        let sql = `select * from user where userid=? and passwd=password(?)`; // [기말과제 추가]
        let [rows] = await dbConn.query(sql, [userid, passwd]); // [기말과제 추가]
        if(rows.length == 0) {
            console.error('로그인 실패');
            return res.render('login_res', {error: true, msg: '아이디 또는 비밀번호가 일치하지 않습니다.'});
        }
        // 로그인 성공
        let name = rows[0].name; //name 값을 불러올 수 있음
        // 세션에 사용자 정보 저장
        req.session.userid = rows[0].userid; // [기말과제 추가]
        req.session.name = name;
        return res.render('login_res', {error: false, name: name});
    } catch(err){
        console.error('select 쿼리 실행 오류 발생:', err);
        return res.status(400).send('쿼리 실행 오류');
    }
});

router.route('/info')
.get((req, res)=>{
    //세션에서 로그인 사용자 정보 가져오기
    const userid = req.session.userid;
    const name = req.session.name;
    if(!userid || !name) {
        return res.status(401).send('로그인이 필요합니다.')
    }
    return res.status(200).send(`사용자 정보 : ${userid} / ${name}`);
})
router.route('/logout') // [기말과제 추가]
.get((req, res)=>{ // [기말과제 추가]
    req.session.destroy(()=> res.redirect('/users/login')); // [기말과제 추가]
}); // [기말과제 추가]
module.exports = router;