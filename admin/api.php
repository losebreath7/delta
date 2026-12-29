<?php
declare(strict_types=1);
ini_set('display_errors','0');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Content-Type: application/json; charset=utf-8');
function reply($data, $status=200){
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
    exit;
}
function check($ok,$msg='Проверьте заполнение полей.', $status=422){
    if(!$ok) reply(['error'=>$msg],$status);
}
function writeFileSafe($file,$bytes){
    $tmp=$file.'.'.bin2hex(random_bytes(6));
    if(file_put_contents($tmp,$bytes)!==strlen($bytes)||!rename($tmp,$file))
        throw new RuntimeException('write');
}
set_exception_handler(function($e){error_log('Delta CMS: '.$e->getMessage());reply(['error'=>'Ошибка сервера. Проверьте права на папку данных.'],500);});
umask(0077);
$dir=dirname(__DIR__,2).'/.delta-cms';
$db="$dir/catalog.json";
$pass="$dir/password";
$key="$dir/setup";
$action=$_GET['action']??'';
if($action==='media'){
    $name=$_GET['name']??'';
    check(is_string($name)&&preg_match('/^[a-f0-9]{64}\.(jpg|webp|png)$/D',$name,$m)&&is_file("$dir/$name"),'Нет файла',404);
    header('Content-Type: image/'.($m[1]==='jpg'?'jpeg':$m[1]));
    header("Content-Security-Policy: default-src 'none'; sandbox");
    header('Cache-Control: public, max-age=31536000, immutable');
    readfile("$dir/$name"); exit;
}
if($action==='public'){
    if(!is_file($db)) reply(null);
    $content=file_get_contents($db);
    check($content!==false,'Ошибка чтения',500);
    echo $content; exit;
}
check(!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS']!=='off' || in_array($_SERVER['SERVER_NAME'],['localhost','127.0.0.1'],true),'Откройте панель по HTTPS.',403);
if(!is_dir($dir)&&!mkdir($dir,0700)&&!is_dir($dir)) throw new RuntimeException('storage');
if(!is_dir("$dir/sessions")&&!mkdir("$dir/sessions",0700)&&!is_dir("$dir/sessions")) throw new RuntimeException('sessions');
session_save_path("$dir/sessions");
session_name('delta_editor');
check(session_start(['cookie_path'=>'/admin/','cookie_httponly'=>true,'cookie_secure'=>!empty($_SERVER['HTTPS']),'cookie_samesite'=>'Strict','use_strict_mode'=>1,'use_only_cookies'=>1]),'Не удалось создать сессию.',500);
$_SESSION['csrf']??=bin2hex(random_bytes(24));
if($action!=='session'){
    check($_SERVER['REQUEST_METHOD']==='POST' && hash_equals($_SESSION['csrf'],$_SERVER['HTTP_X_CSRF']??''),'Обновите страницу для повторного входа.',403);
}
$lock=fopen("$dir/lock",'c');
if(!$lock||!flock($lock,LOCK_EX)) throw new RuntimeException('lock');
if(!is_file($pass)&&!is_file($key)) writeFileSafe($key,bin2hex(random_bytes(20)));
if($action==='logout'){session_destroy();reply(true);}
if($action==='login'){
    $rate="$dir/login-".hash('sha256',$_SERVER['REMOTE_ADDR']);
    $tries=is_file($rate)?json_decode(file_get_contents($rate),true):[];
    $tries=array_values(array_filter($tries,fn($t)=>$t>time()-600));
    check(count($tries)<8,'Слишком много попыток. Попробуйте через 10 минут.',429);
    $tries[]=time();writeFileSafe($rate,json_encode($tries));
    $pwd=$_POST['password']??'';
    check(is_string($pwd)&&strlen($pwd)>=12&&strlen($pwd)<=72,'Пароль должен занимать от 12 до 72 байт.');
    if(!is_file($pass)){
        check(hash_equals(trim(file_get_contents($key)),trim($_POST['key']??'')),'Неверный код установки.',403);
        writeFileSafe($pass,password_hash($pwd,PASSWORD_DEFAULT));
        unlink($key);
    }else check(password_verify($pwd,file_get_contents($pass)),'Неверный пароль.',403);
    unlink($rate);
    session_regenerate_id(true);
    $_SESSION=['csrf'=>bin2hex(random_bytes(24)),'until'=>time()+1800,'auth'=>hash_file('sha256',$pass)];
}
$auth=($_SESSION['until']??0)>time()&&is_file($pass)&&hash_file('sha256',$pass)===($_SESSION['auth']??null);
if($auth) $_SESSION['until']=time()+1800;
$version=is_file($db)?hash_file('sha256',$db):'initial';
if(in_array($action,['session','login'],true)){
    reply(['csrf'=>$_SESSION['csrf'],'setup'=>!is_file($pass),'auth'=>$auth,'version'=>$version,
        'data'=>$auth&&is_file($db)?json_decode(file_get_contents($db),true,64,JSON_THROW_ON_ERROR):null]);
}
check($auth,'Сеанс истёк. Войдите заново.',401);
if($action==='upload'){
    $f=$_FILES['image']??[];
    check(($f['error']??1)===0&&$f['size']<=8388608,'Загрузите изображение до 8 МБ в пределах лимита хостинга.');
    $tmp=$f['tmp_name'];
    $info=@getimagesize($tmp);
    $ext=[IMAGETYPE_JPEG=>'jpg',IMAGETYPE_PNG=>'png',IMAGETYPE_WEBP=>'webp'][$info[2]??0]??null;
    check($ext&&$info[0]*$info[1]<=32000000,'Нужен JPG, PNG или WebP до 32 Мп.');
    $name=hash_file('sha256',$tmp).'.'.$ext;
    if(!is_file("$dir/$name")&&!move_uploaded_file($tmp,"$dir/$name")) throw new RuntimeException('upload');
    reply("admin/api.php?action=media&name=$name");
}
check($action==='save','Нет операции',404);
check(($_POST['version']??'')===$version,'Каталог изменён в другой вкладке. Обновите страницу.',409);
$raw=$_POST['data']??'';
check(strlen($raw)<3000000,'Каталог превышает 3 МБ.');
$data=json_decode($raw,true,32);
function labelOk($s){return is_string($s)&&trim($s)!==''&&strlen($s)<=500;}
function items($a){return is_array($a)&&array_is_list($a);}
function imageOk($s,$type){
    global $dir;
    if(!is_string($s)) return false;
    if(preg_match('~^admin/api\.php\?action=media&name=([a-f0-9]{64}\.(?:jpg|webp|png))$~D',$s,$m)) return is_file("$dir/$m[1]");
    return preg_match("~^$type/(?:[a-zA-Z0-9_-]+/)*[a-zA-Z0-9_-]+\\.(jpg|webp|png)$~D",$s);
}
foreach(['categories','products','certificates'] as $k) check(items($data[$k]??null));
$cats=$data['categories'];
check(count(array_unique($cats))===count($cats)&&!in_array('Всё',$cats,true),'Категории должны иметь разные названия.');
foreach($cats as $c) check(labelOk($c));
$ids=[];
foreach($data['products'] as $p){
    check(labelOk($p['name']??null)&&preg_match('/^[a-zA-Z0-9_-]{1,64}$/D',$p['id']??'')&&!isset($ids[$p['id']]));
    $ids[$p['id']]=true;
    check(in_array($p['category']??null,$cats,true),'Выберите категорию товара.');
    check(is_string($p['description']??'')&&is_string($p['details']??'')&&items($p['specs']??null)&&items($p['gallery']??[]));
    foreach($p['specs'] as $s) check(labelOk($s['name']??null)&&is_string($s['value']??null)&&trim($s['value'])!=='','Заполните характеристики.');
    foreach(array_merge([$p['image']??null],$p['gallery']??[]) as $i) check(imageOk($i,'products'),'Проверьте фотографии товара.');
}
foreach($data['certificates'] as $c) check(labelOk($c['name']??null)&&imageOk($c['image']??null,'certificates'),'Укажите название и изображение сертификата.');
if(is_file($db)) writeFileSafe("$dir/previous.json",file_get_contents($db));
writeFileSafe($db,$raw);
reply(hash('sha256',$raw));
