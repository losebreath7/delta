<?php
function promoState($dir){
    $path="$dir/promo.json";
    $id=is_file($path)?json_decode(file_get_contents($path),true)['id']??'':'';
    $prefix='/delta-promo';
    if(is_string($id)&&preg_match('/^[a-f0-9]{32}$/D',$id)&&is_file(__DIR__."/../promo-files/$id.mp4")&&is_file(__DIR__."/../promo-files/$id.jpg")){
        return ['id'=>$id,'src'=>"/promo-files/$id.mp4",'poster'=>"/promo-files/$id.jpg"];
    }
    return ['id'=>'','src'=>"$prefix.mp4",'poster'=>"$prefix-poster.jpg"];
}
function promoAction($action,$dir){
    $base=__DIR__.'/../promo-files';
    $current=promoState($dir);
    if($action==='promo')reply($current);
    check(($_POST['version']??null)===$current['id'],'Видео изменилось. Откройте раздел заново.',409);
    $tmp="$dir/promo.part";
    if($action==='promo-start'){
        $size=filter_var($_POST['size']??0,FILTER_VALIDATE_INT);
        check($size>32&&$size<=100*1024*1024,'Максимум 100 МБ после сжатия.');
        $id=bin2hex(random_bytes(16));
        writeFileSafe($tmp,'');
        writeFileSafe("$dir/upload-id",$id);
        $_SESSION['promo']=[$id,$size];
        reply($id);
    }
    if($action==='promo-reset'){
        writeFileSafe("$dir/promo.json",'{"id":""}');
        reply(promoState($dir));
    }
    [$id,$size]=$_SESSION['promo']??[null,0];
    check($id&&$id===($_POST['id']??null)&&$id===file_get_contents("$dir/upload-id")&&is_file($tmp),'Загрузка прервана. Повторите ещё раз.',409);
    $file=$_FILES['file']??[];
    check(($file['error']??1)===UPLOAD_ERR_OK&&$file['size']>0&&$file['size']<=1048576&&is_uploaded_file($file['tmp_name']),'Ошибка передачи файла.');
    $pos=filesize($tmp);
    if($action==='promo-chunk'){
        check((string)$pos===($_POST['offset']??'')&&$pos+$file['size']<=$size,'Нарушена последовательность загрузки.');
        check(file_put_contents($tmp,file_get_contents($file['tmp_name']),FILE_APPEND)===$file['size'],'Проверьте свободное место на хостинге.');
        reply(true);
    }
    check($action==='promo-finish'&&$pos===$size,'Видео получено не полностью.');
    $head=file_get_contents($tmp,false,null,0,min($size,1048576));
    check(substr($head,4,4)==='ftyp'&&str_contains($head,'moov')&&str_contains($head,'avc1'),'Нужен MP4 H.264.');
    $info=@getimagesize($file['tmp_name']);
    check($info&&$info[2]===IMAGETYPE_JPEG&&max($info[0],$info[1])<=1920,'Ошибка обложки.');
    if(!is_dir($base)){
        check(mkdir($base,0755)&&chmod($base,0755),'Не удалось создать каталог видео.');
    }
    $mp4="$base/$id.mp4";$jpg="$base/$id.jpg";
    check(move_uploaded_file($file['tmp_name'],$jpg)&&rename($tmp,$mp4)&&chmod($jpg,0644)&&chmod($mp4,0644),'Ошибка сохранения видео.');
    writeFileSafe("$dir/promo.json",json_encode(['id'=>$id]));
    unset($_SESSION['promo']);
    foreach(glob("$base/*")?:[] as $old){
        if(preg_match('/^([a-f0-9]{32})\.(mp4|jpg)$/D',basename($old),$m)&&!in_array($m[1],[$id,$current['id']],true))unlink($old);
    }
    reply(promoState($dir));
}
