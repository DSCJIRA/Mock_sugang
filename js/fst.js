// 더 이상 방문 기록을 처리하지 않습니다. 매번 안내를 띄우려면 로컬스토리지 사용을 중단.
function enterSite() {
    // 안내를 본 기록을 저장하지 않음
    window.location.href = '../html/time-setup.html';
}

// DOMContentLoaded 후 body를 가시적으로 표시
window.addEventListener('DOMContentLoaded', () => {
    document.body.style.visibility = 'visible';
});
