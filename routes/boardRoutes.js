// express module 불러오기
const express = require('express');
// 라우터 생성
const router = express.Router();
// 라우팅 설정
router.use((req,res,next)=>{ // [기말과제 추가]
    if(!req.session.userid) return res.redirect('/users/login'); // [기말과제 추가]
    next(); // [기말과제 추가]
}); // [기말과제 추가]
async function checkWriter(req,res,next){ // [기말과제 추가]
    let dbConn = require('../db/dbConnect'); // [기말과제 추가]
    try{ // [기말과제 추가]
        let [rows] = await dbConn.query('select userid from board where idx=?', [req.params.idx]); // [기말과제 추가]
        if(rows.length == 0) return res.status(404).send('글이 존재하지 않습니다.'); // [기말과제 추가]
        if(rows[0].userid !== req.session.userid) return res.status(403).send('작성자만 수정/삭제할 수 있습니다.'); // [기말과제 추가]
        next(); // [기말과제 추가]
    } catch(err) { // [기말과제 추가]
        console.error('작성자 확인 오류:', err); // [기말과제 추가]
        res.status(400).send('글 조회 오류'); // [기말과제 추가]
    } // [기말과제 추가]
} // [기말과제 추가]
router.route('/write')
.get((req,res)=>{
    res.render('write', {userid: req.session.userid}); // [기말과제 추가]
})
.post(async(req, res)=>{
    // post data 가져오기
    const {title, content} = req.body; // [기말과제 추가]
    const userid = req.session.userid; // [기말과제 추가]
    if(!userid || !title|| !content) {
        return res.status(400).send('필수값이 입력되지 않았습니다.');
    }
    //mysql 연결 불러오기
    let dbConn = require('../db/dbConnect');
    // 글 등록
    try{
        let sql = `insert into board values(NULL, ?, ?, ?, 0, NOW(),'')`; // [기말과제 추가]
        let [results] = await dbConn.query(sql, [userid, title, content]); // [기말과제 추가]
        console.log('글쓰기 성공:', results);
        return res.render('write_res', {error: false});
    } catch(err) {
    console.error('쿼리 실행 오류:', err);
    console.error('오류 코드:', err.code);
    console.error('오류 메시지:', err.sqlMessage);

    return res.status(400).send('쿼리 실행 오류');
    };
});


//리스트 페이지
router.route('/list{/:page}') //선택적 파라메터로 page값 받기
.get(async (req,res)=>{
    let page = req.params.page || 0; // page값이 없으면 0으로 설정
    const keyword = String(req.query.keyword || '').trim(); // [기말과제 추가]
    const where = keyword ? 'where title like ? or content like ?' : ''; // [기말과제 추가]
    const like = `%${keyword.replace(/[\\%_]/g, '\\$&')}%`; // [기말과제 추가]
    const params = keyword ? [like, like] : []; // [기말과제 추가]
    //db 연결
    let dbConn = require('../db/dbConnect');
    // 전체 글의 수 확인
    let totalCount = 0; // 전체 글 수
    let pageCount = 5; // 페이지당 글 수
    let totalPage = 0; // 전체 페이지 수
    let offset = 0; // 페이지의 첫 글의 위치
    try{
        let sql = `select count(*) as cnt from board ${where}`; // [기말과제 추가]
        let [results] = await dbConn.query(sql, params); // [기말과제 추가]
        totalCount = results[0].cnt; 
        totalPage = Math.ceil(totalCount / pageCount); 
        if (page < 0 ) page = 0;
        if (page >= totalPage) page = totalPage - 1;
        page = Math.max(0, Math.floor(Number(page)) || 0); // [기말과제 추가]
        offset = page * pageCount;  // [기말과제 추가]

    } catch(err) {
        console.error('전체 글 개수 조회 오류:', err);
        return res.status(400).send('게시판 목록 조회 오류');
    }
    // 해당 페이지의 글 목록 조회 
    try{
        let sql = `select * from board ${where} order by idx desc limit ${offset}, ${pageCount}`; // [기말과제 추가]
        let [rows] = await dbConn.query(sql, params); // [기말과제 추가]
        return res.render('list', {rows, page, totalPage, keyword, userid: req.session.userid}); // [기말과제 추가]
    } catch(err) {
        console.error(`${page} 페이지 글 목록 조회 오류:`, err);
        return res.status(400).send('게시판 목록 조회 오류');
    }
});

//글 보기
router.route('/view/:idx')
.get(async(req,res)=>{
    let idx = req.params.idx;
//db연결
let dbConn = require('../db/dbConnect');

function nl2br(str) {
    if( typeof str !== 'string' ) return str;
    return str.replace(/\n/g, '<br>');
}


try{
    //해당 글 불러오기
    let sql = `select * from board where idx=?`; // [기말과제 추가]
    let [rows] = await dbConn.query(sql, [idx]); // [기말과제 추가]
    if(rows.length == 0) {
        return res.status(404).send('글이 존재하지 않습니다.');
    }
    if(rows[0].userid !== req.session.userid) { // [기말과제 추가]
        await dbConn.query('update board set hit=hit+1 where idx=?', [idx]); // [기말과제 추가]
        rows[0].hit++; // [기말과제 추가]
    } // [기말과제 추가]
    const page = Math.max(0, Math.floor(Number(req.query.page)) || 0); // [기말과제 추가]
    const keyword = String(req.query.keyword || ''); // [기말과제 추가]
    return res.render('view', {row: rows[0], nl2br, page, keyword, userid: req.session.userid}); // [기말과제 추가]
} catch(err) {  
    console.error(`${idx} 번호글 조회 오류:`, err);
    res.status(400).send('글 조회 오류');
    }  
});

//글 내보내기
// router.route(`/edit/:idx`) // [기말과제 추가]
// .get( (req,res)=>{ // [기말과제 추가]
//     }) // [기말과제 추가]
// .post(async(req,res)=>{ // [기말과제 추가]
//     }) // [기말과제 추가]


//글 수정
router.route(`/edit/:idx`)
.get(checkWriter, async(req,res)=>{ // [기말과제 추가]
    let idx = req.params.idx; // [기말과제 추가]
    let dbConn = require('../db/dbConnect'); // [기말과제 추가]
    try{
        let sql = `select * from board where idx=?`; // [기말과제 추가]
        let [rows] = await dbConn.query(sql, [idx]); // [기말과제 추가]
        if(rows.length == 0) {
            return res.status(404).send('글이 존재하지 않습니다.');
        }
        return res.render('edit', {row: rows[0]});
    } catch(err) {  
        console.error(`${idx} 번호글 조회 오류:`, err);
        res.status(400).send('글 조회 오류');
} 
})
.post(checkWriter, async(req,res)=>{ // [기말과제 추가]
    let idx = req.params.idx; // [기말과제 추가]
    // post // [기말과제 추가] data 가져오기
    let {userid, title, content} = req.body;
    if( ! userid || !title || !content) {
        return res.status(400).send('필수값이 입력되지 않았습니다.');
    }
    //db dusruf
    let dbConn = require('../db/dbConnect');
    try{
        //글 수정 쿼리
        let sql = `update board set title=?, content=? where idx=?`; // [기말과제 추가]
        let [results] = await dbConn.query(sql, [title, content, idx]); // [기말과제 추가]
        console.log('글수정 성공:', results);
        return res.render('edit_res', {error: false});
    } catch(err) {
        console.error('update 쿼리 오류:', err);
        return res.render('edit_res', {error: true});
 }
});


//글 삭제
router.route(`/delete/:idx`)
.get(checkWriter, async(req,res)=>{ // [기말과제 추가]
    let idx = req.params.idx; // [기말과제 추가]
    return res.render('del', {idx: idx}); // [기말과제 추가]
})
.post(checkWriter, async(req,res)=>{ // [기말과제 추가]
    let idx = req.params.idx; // [기말과제 추가]
    // db // [기말과제 추가]연결 
    let dbConn = require('../db/dbConnect');
    try{
        let sql = `delete from board where idx=?`; // [기말과제 추가]
        let [results] = await dbConn.query(sql, [idx]); // [기말과제 추가]
        return res.render('del_res', {error: false});
    
    } catch(err) {
        console.error('delete 쿼리 오류:', err);
        return res.render('del_res', {error: true});
    }
})




// 모듈 내보내기
module.exports = router;