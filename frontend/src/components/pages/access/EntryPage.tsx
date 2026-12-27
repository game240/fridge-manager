import { useState } from 'react';
import { Check, Refrigerator } from 'lucide-react';
import { api, User } from '../../../api';
import { Button } from '../../atoms/Button';
import { Input } from '../../atoms/Input';
import { Select } from '../../atoms/Select';

type EntryValue = { accessCode: string; userId: number; userName: string };

export function EntryPage({ onReady }: { onReady: (value: EntryValue) => void }) {
  const [code, setCode] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState('');
  const [newName, setNewName] = useState('');
  const [color, setColor] = useState('#2563EB');
  const [verifying, setVerifying] = useState(false);
  const [creating, setCreating] = useState(false);

  async function verify() {
    if (verifying) return;
    const enteredCode = code.trim();
    setError('');
    setVerifying(true);
    try {
      const result = await api.verify(enteredCode);
      if (!result.valid) throw new Error('입장 코드가 올바르지 않습니다.');
      setUsers(await api.users(enteredCode));
      setVerified(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : '입장할 수 없습니다.');
    } finally {
      setVerifying(false);
    }
  }

  async function create() {
    if (creating) return;
    setError('');
    setCreating(true);
    try {
      const user = await api.createUser(newName.trim(), color, code.trim());
      onReady({ accessCode: code.trim(), userId: user.id, userName: user.name });
    } catch (err) {
      setError(err instanceof Error ? err.message : '사용자를 만들 수 없습니다.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <main className="min-h-screen max-w-[480px] mx-auto bg-[#fbfcfa] px-7 pt-[11vh] pb-10 md:mt-[30px] md:min-h-[calc(100vh-60px)] md:rounded-3xl">
      <div className="grid place-items-center w-[52px] h-[52px] mb-[34px] rounded-[14px] bg-[#173e35] text-white">
        <Refrigerator size={26} />
      </div>
      <p className="m-0 max-w-full break-words text-2xl font-extrabold leading-[1.15] tracking-[-0.01em] text-[#173e35]">
        공용 냉장고 반출입 관리 체계
      </p>
      <h1 className="m-0 mt-4">
        함께 쓰는 냉장고를
        <br />
        <em>한눈에</em> 관리해요
      </h1>
      {!verified ? (
        <div className="grid gap-3.5 mt-[42px]">
          <label className="grid gap-2 font-medium" htmlFor="access-code">
            공용 입장 코드
            <Input
              id="access-code"
              type="password"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="입장 코드"
              onKeyDown={(event) => event.key === 'Enter' && verify()}
            />
          </label>
          <Button className="w-full" onClick={verify} disabled={verifying}>
            {verifying ? '확인 중...' : '냉장고 들어가기'}
          </Button>
        </div>
      ) : (
        <div className="grid gap-3.5 mt-[42px]">
          <label className="grid gap-2 font-medium" htmlFor="user-select">
            나는 누구인가요
            <Select
              id="user-select"
              value={selected}
              onChange={(event) => setSelected(event.target.value)}
            >
              <option value="">이름을 선택하세요</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </Select>
          </label>
          {selected && (
            <Button
              className="w-full"
              onClick={() => {
                const user = users.find((item) => String(item.id) === selected)!;
                onReady({ accessCode: code, userId: user.id, userName: user.name });
              }}
            >
              이 이름으로 시작하기 <Check size={18} />
            </Button>
          )}
          <div className="flex flex-wrap items-center gap-[7px] text-[12px] font-medium text-[#586a61]">
            <span>새 이름</span>
            <Input
              className="h-10 w-auto min-w-28 flex-1 py-2.5"
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="이름"
              aria-label="새 이름"
            />
            <input
              className="h-10 w-10 shrink-0 cursor-pointer rounded-[10px] border border-[#dce5e0] bg-white p-1"
              type="color"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              aria-label="이름 색상"
            />
            <Button
              variant="outline"
              className="min-h-10 rounded-[10px] px-3.5 py-2.5"
              onClick={create}
              disabled={creating}
            >
              {creating ? '추가 중...' : '추가'}
            </Button>
          </div>
        </div>
      )}
      {error && (
        <p className="text-[13px] text-[#c24545]" role="alert">
          {error}
        </p>
      )}
    </main>
  );
}
