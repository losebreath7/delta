<?php
require __DIR__.'/admin/model.php';
umask(0077);
header('Content-Type: application/json');
header('Cache-Control: no-store');
function reject($n){http_response_code($n);exit('false');}
if(!is_file("$dir/enable-inbox"))reject(404);
if($_SERVER['REQUEST_METHOD']!=='POST'||($_SERVER['HTTP_X_DELTA']??'')!=='1'||($_POST['consent']??'')!=='yes')reject(403);
if((empty($_SERVER['HTTPS'])||$_SERVER['HTTPS']==='off')&&!in_array($_SERVER['SERVER_NAME'],['localhost','127.0.0.1']))reject(403);
$d=published();
$name=trim($_POST['name']??'');$phone=trim($_POST['phone']??'');$task=trim($_POST['task']??'');
if(!$name||strlen($name)>400||strlen($task)>8000||!preg_match('/^\+?[0-9 ().–—-]{7,40}$/uD',$phone)||!preg_match('/^\d{7,15}$/D',preg_replace('/\D/','',$phone)))reject(422);
$type=($_POST['support']??'')==='yes'?'Техподдержка':'Консультация';
if(isset($_POST['cart'])){
    $type='Заказ';$cart=json_decode($_POST['cart'],true);
    if(!$cart||!is_array($cart)||count($cart)>500)reject(422);
    $items=array_column($d['products'],'name','id');$task='';
    foreach($cart as $id=>$qty){
        if(!isset($items[$id])||!is_int($qty)||$qty<1||$qty>999)reject(422);
        $task.=$items[$id]." × $qty\n";
    }
}
if(!is_dir("$dir/leads")&&!mkdir("$dir/leads",0700)&&!is_dir("$dir/leads"))reject(500);
$rate=fopen("$dir/request-limit",'c+');
if(!$rate||!flock($rate,LOCK_EX))reject(500);
$hits=array_filter(json_decode(stream_get_contents($rate),true)?:[],fn($v)=>$v>time()-60);
$ip=hash('sha256',$_SERVER['REMOTE_ADDR']);
if(isset($hits[$ip])||count($hits)>=60)reject(429);
$hits[$ip]=time();rewind($rate);ftruncate($rate,0);fwrite($rate,js($hits));fclose($rate);
$id=bin2hex(random_bytes(16));$date=gmdate('c');$status='Новая';$consent='29.12.2026';
$record=compact('name','phone','task','type','id','date','status','consent');
$path="$dir/leads/$id";
$bytes=js($record);
if(file_put_contents("$path.tmp",$bytes)!==strlen($bytes)||!rename("$path.tmp","$path.json"))reject(500);
echo 'true';
if(function_exists('fastcgi_finish_request'))fastcgi_finish_request();
if(function_exists('mail')){
    $subject='=?UTF-8?B?'.base64_encode("DELTA — $type").'?=';
    if(!@mail($d['contacts']['email'],$subject,"$name\n$phone\n$task\nСогласие от $consent","From: info@deltacs.kz\r\nContent-Type: text/plain; charset=UTF-8"))error_log("DELTA mail failed $id");
}
