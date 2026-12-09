#include<iostream>
using namespace std;

string s;

int main()
{
 cin >> s;
 int n = s.size();
 int p = n - 1;
 for (int i = 0; i < n - 1; i++)
  if (s[i] > s[i + 1])
    {
	  p=i;
      break;
    }
 cout << s.substr(0, p) + s.substr(p + 1) << endl;
}

